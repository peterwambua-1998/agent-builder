import {
    Injectable,
    NotFoundException,
    BadRequestException,
    Inject,
    Logger
} from '@nestjs/common';
import type { Model } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import { POStatus, PurchaseOrder } from './entities/purchase-order.entity';
import { POItem, POItemCreationAttributes } from './entities/po-item.entity';
import {
    POApprovalWorkflow,
    ApprovalStatus
} from './entities/po-approval-workflow.entity';
import type { CreatePurchaseOrderDto } from './dto/create-purchase-order.dto';
import type { UpdatePurchaseOrderDto } from './dto/update-purchase-order.dto';
// import  { CatalogClientService } from "../catalog-client/catalog-client.service" // Commented out
import { SuppliersService } from '../suppliers/suppliers.service';
import { Supplier } from '../suppliers/entities/supplier.entity';
import { InjectModel } from '@nestjs/sequelize';
import { Op } from 'sequelize';

@Injectable()
export class PurchaseOrdersService {
    private readonly logger = new Logger(PurchaseOrdersService.name);

    constructor(
        @Inject(Sequelize) private sequelize: Sequelize,

        @InjectModel(PurchaseOrder)
        private readonly purchaseOrderModel: typeof PurchaseOrder,

        @InjectModel(POItem)
        private readonly poItemModel: typeof POItem,

        @InjectModel(POApprovalWorkflow)
        private readonly approvalModel: typeof POApprovalWorkflow,

        // private readonly catalogClientService: CatalogClientService, // Commented out
        private readonly suppliersService: SuppliersService
    ) {}

    async create(
        createPurchaseOrderDto: CreatePurchaseOrderDto,
        userId: string
    ): Promise<PurchaseOrder> {
        const transaction = await this.sequelize.transaction();
        try {
            const supplier = await this.suppliersService.findOne(
                createPurchaseOrderDto.supplier_id,
                userId
            );
            if (!supplier) {
                throw new NotFoundException('Supplier not found');
            }

            const poNumber = await this.generatePONumber();
            const purchaseOrder = await this.purchaseOrderModel.create(
                {
                    ...(createPurchaseOrderDto as any),
                    po_number: poNumber,
                    userId // Add userId to the purchase order
                },
                { transaction }
            );

            let subtotal = 0;
            for (const itemDto of createPurchaseOrderDto.items) {
                // Basic validation - just check if product_id and variant_id are provided
                if (!itemDto.product_id) {
                    throw new BadRequestException('Product ID is required');
                }
                if (!itemDto.variant_id) {
                    throw new BadRequestException('Variant ID is required');
                }

                const itemSubtotal = itemDto.quantity * itemDto.unit_cost;
                const itemTotal =
                    itemSubtotal +
                    (itemDto.tax_amount || 0) -
                    (itemDto.discount_amount || 0);

                await this.poItemModel.create(
                    {
                        po_id: purchaseOrder.id,
                        ...(itemDto as any),
                        subtotal: itemSubtotal,
                        total_amount: itemTotal,
                        userId // Add userId to PO items
                    },
                    { transaction }
                );

                subtotal += itemSubtotal;
            }

            const totalAmount =
                subtotal +
                (createPurchaseOrderDto.tax_amount || 0) +
                (createPurchaseOrderDto.shipping_amount || 0) -
                (createPurchaseOrderDto.discount_amount || 0);

            await purchaseOrder.update(
                {
                    subtotal,
                    total_amount: totalAmount
                },
                { transaction }
            );

            await transaction.commit();
            return this.findOne(purchaseOrder.id, userId);
        } catch (error) {
            await transaction.rollback();
            if (error.name === 'SequelizeUniqueConstraintError') {
                throw new BadRequestException(
                    error?.errors?.[0]?.message || 'Duplicate entry detected'
                );
            }
            if (
                error instanceof NotFoundException ||
                error instanceof BadRequestException
            ) {
                throw error;
            }
            throw new Error(
                `Failed to create purchase order: ${error.message}`
            );
        }
    }

    async findAll(userId: string): Promise<PurchaseOrder[]> {
        return this.purchaseOrderModel.findAll({
            where: { userId },
            include: [
                { model: Supplier },
                { model: POItem },
                { model: POApprovalWorkflow }
            ],
            order: [['created_at', 'DESC']]
        });
    }

    async findOne(id: string, userId: string): Promise<PurchaseOrder> {
        const purchaseOrder = await this.purchaseOrderModel.findOne({
            where: { id, userId },
            include: [
                { model: Supplier },
                { model: POItem },
                { model: POApprovalWorkflow }
            ]
        });
        if (!purchaseOrder) {
            throw new NotFoundException(
                `Purchase Order with ID ${id} not found`
            );
        }
        return purchaseOrder;
    }

    async update(
        id: string,
        updatePurchaseOrderDto: UpdatePurchaseOrderDto,
        userId: string
    ): Promise<PurchaseOrder> {
        const purchaseOrder = await this.findOne(id, userId);

        this.logger.log(`Attempting to update Purchase Order ID: ${id}`);
        this.logger.log(`Current Status: ${purchaseOrder.status}`);

        // Allow updates for both DRAFT and PENDING_APPROVAL statuses
        const editableStatuses = [POStatus.DRAFT, POStatus.PENDING_APPROVAL];

        if (!editableStatuses.includes(purchaseOrder.status)) {
            this.logger.warn(
                `Update rejected - PO ${id} has status: ${purchaseOrder.status}, allowed statuses: ${editableStatuses.join(', ')}`
            );
            throw new BadRequestException(
                `Cannot update purchase order with status: ${purchaseOrder.status}. Only draft and pending approval orders can be updated.`
            );
        }

        this.logger.log(
            `Updating Purchase Order ${id} - Status: ${purchaseOrder.status} is allowed`
        );

        // Extract items from the DTO if present
        const { items, ...orderData } = updatePurchaseOrderDto;

        // Prepare order update data
        const updateData = {
            ...orderData,
            expected_delivery_date:
                updatePurchaseOrderDto.expected_delivery_date
                    ? new Date(updatePurchaseOrderDto.expected_delivery_date)
                    : undefined
        };

        // Start a transaction to ensure data consistency
        const transaction = await this.sequelize.transaction();

        try {
            // Update the purchase order header
            await purchaseOrder.update(updateData as any, { transaction });

            // Handle items update if provided
            if (items && Array.isArray(items) && items.length > 0) {
                this.logger.log(
                    `Updating ${items.length} items for Purchase Order ${id}`
                );

                // Get existing items
                const existingItems = await this.poItemModel.findAll({
                    where: { po_id: id },
                    transaction
                });

                const existingItemIds = existingItems.map((item) => item.id);
                const updatedItemIds: string[] = [];

                let newSubtotal = 0;

                // Update or create items
                for (const itemDto of items) {
                    // Calculate item amounts
                    const itemSubtotal = itemDto.quantity * itemDto.unit_cost;
                    const itemTaxAmount = itemDto.tax_amount || 0;
                    const itemDiscountAmount = itemDto.discount_amount || 0;
                    const itemTotalAmount =
                        itemSubtotal + itemTaxAmount - itemDiscountAmount;

                    newSubtotal += itemSubtotal;

                    if (itemDto.id && existingItemIds.includes(itemDto.id)) {
                        // Update existing item
                        this.logger.log(
                            `Updating existing item ${itemDto.id} - Quantity: ${itemDto.quantity}`
                        );

                        const updateData: any = {
                            product_id: itemDto.product_id,
                            variant_id: itemDto.variant_id,
                            quantity: itemDto.quantity,
                            received_quantity: itemDto.received_quantity || 0,
                            unit_cost: itemDto.unit_cost,
                            subtotal: itemSubtotal,
                            tax_amount: itemTaxAmount,
                            discount_amount: itemDiscountAmount,
                            total_amount: itemTotalAmount
                        };

                        if (
                            itemDto.expected_delivery_date !== undefined &&
                            itemDto.expected_delivery_date !== null
                        ) {
                            updateData.expected_delivery_date =
                                itemDto.expected_delivery_date;
                        }

                        await this.poItemModel.update(updateData, {
                            where: { id: itemDto.id, po_id: id },
                            transaction
                        });

                        updatedItemIds.push(itemDto.id);
                    } else {
                        // Create new item
                        this.logger.log(
                            `Creating new item for product ${itemDto.product_id} - Quantity: ${itemDto.quantity}`
                        );

                        const newItem = await this.poItemModel.create(
                            {
                                po_id: id,
                                product_id: itemDto.product_id,
                                variant_id: itemDto.variant_id,
                                quantity: itemDto.quantity,
                                received_quantity:
                                    itemDto.received_quantity || 0,
                                unit_cost: itemDto.unit_cost,
                                subtotal: itemSubtotal,
                                tax_amount: itemTaxAmount,
                                discount_amount: itemDiscountAmount,
                                total_amount: itemTotalAmount,
                                expected_delivery_date:
                                    itemDto.expected_delivery_date
                                        ? new Date(
                                              itemDto.expected_delivery_date
                                          )
                                        : new Date()
                            } as POItemCreationAttributes,
                            { transaction }
                        );

                        if (newItem.id) {
                            updatedItemIds.push(newItem.id);
                        }
                    }
                }

                // Delete items that were removed (exist in DB but not in update)
                const itemsToDelete = existingItemIds.filter(
                    (itemId) => !updatedItemIds.includes(itemId)
                );
                if (itemsToDelete.length > 0) {
                    this.logger.log(
                        `Deleting ${itemsToDelete.length} removed items: ${itemsToDelete.join(', ')}`
                    );
                    await this.poItemModel.destroy({
                        where: {
                            id: itemsToDelete,
                            po_id: id
                        },
                        transaction
                    });
                }

                // Recalculate and update the purchase order totals
                const newTotalAmount =
                    newSubtotal +
                    (updatePurchaseOrderDto.tax_amount || 0) +
                    (updatePurchaseOrderDto.shipping_amount || 0) -
                    (updatePurchaseOrderDto.discount_amount || 0);

                this.logger.log(
                    `Recalculated totals - Subtotal: ${newSubtotal}, Total: ${newTotalAmount}`
                );

                await purchaseOrder.update(
                    {
                        subtotal: newSubtotal,
                        total_amount: newTotalAmount
                    },
                    { transaction }
                );
            }

            // Commit the transaction
            await transaction.commit();
            this.logger.log(
                `Successfully updated Purchase Order ${id} with items`
            );

            // Return the updated purchase order with items
            return this.findOne(id, userId);
        } catch (error) {
            // Rollback the transaction in case of error
            await transaction.rollback();
            this.logger.error(`Error updating Purchase Order ${id}:`, error);
            throw error;
        }
    }

    async approve(
        id: string,
        approverId: string,
        userId: string,
        comments?: string
    ): Promise<PurchaseOrder> {
        const purchaseOrder = await this.findOne(id, userId);
        if (purchaseOrder.status !== POStatus.PENDING_APPROVAL) {
            throw new BadRequestException(
                'Purchase order is not pending approval'
            );
        }

        const transaction: any = await this.sequelize.transaction();
        try {
            // Update approval workflow
            await this.approvalModel.update(
                {
                    status: ApprovalStatus.APPROVED,
                    action_date: new Date(),
                    comments
                },
                {
                    where: {
                        po_id: id,
                        approver_id: approverId,
                        status: ApprovalStatus.PENDING
                    },
                    transaction
                }
            );

            // Update purchase order status
            await purchaseOrder.update(
                {
                    status: POStatus.APPROVED,
                    approved_by: approverId,
                    approval_date: new Date()
                },
                { transaction }
            );

            await transaction.commit();
            return this.findOne(id, userId);
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    async reject(
        id: string,
        approverId: string,
        userId: string,
        comments: string
    ): Promise<PurchaseOrder> {
        const purchaseOrder = await this.findOne(id, userId);
        if (purchaseOrder.status !== POStatus.PENDING_APPROVAL) {
            throw new BadRequestException(
                'Purchase order is not pending approval'
            );
        }

        await this.approvalModel.update(
            {
                status: ApprovalStatus.REJECTED,
                action_date: new Date(),
                comments
            },
            {
                where: {
                    po_id: id,
                    approver_id: approverId,
                    status: ApprovalStatus.PENDING
                }
            }
        );

        await purchaseOrder.update({ status: POStatus.CANCELLED });
        return this.findOne(id, userId);
    }

    private async generatePONumber(): Promise<string> {
        const today = new Date();
        const year = today.getFullYear();
        const month = String(today.getMonth() + 1).padStart(2, '0');
        const count = await this.purchaseOrderModel.count({
            where: {
                created_at: {
                    [Op.gte]: new Date(year, today.getMonth(), 1),
                    [Op.lt]: new Date(year, today.getMonth() + 1, 1)
                }
            }
        });
        return `PO-${year}${month}-${String(count + 1).padStart(4, '0')}`;
    }
}
