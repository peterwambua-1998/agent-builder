import {
    Injectable,
    NotFoundException,
    BadRequestException,
    Inject
} from '@nestjs/common';
import type { Transaction } from 'sequelize';
import { Op } from 'sequelize';
import { POReceipt } from './entities/po-receipt.entity';
import { POReceiptItem } from './entities/po-receipt-item.entity';
import type { CreateReceiptDto } from './dto/create-receipt.dto';
import { PurchaseOrdersService } from '../purchase-orders/purchase-orders.service';
// import  { CatalogClientService } from "../catalog-client/catalog-client.service" // Commented out
import { POStatus } from '../purchase-orders/entities/purchase-order.entity';
import { POItem } from '../purchase-orders/entities/po-item.entity';
import { InjectConnection, InjectModel } from '@nestjs/sequelize';
import { Sequelize } from 'sequelize-typescript';

@Injectable()
export class ReceiptsService {
    constructor(
        @InjectModel(POReceipt)
        private readonly receiptModel: typeof POReceipt,

        @InjectModel(POReceiptItem)
        private readonly receiptItemModel: typeof POReceiptItem,
        @InjectConnection()
        private readonly sequelize: Sequelize,

        private readonly purchaseOrdersService: PurchaseOrdersService
        // private readonly catalogClientService: CatalogClientService, // Commented out
    ) {}

    async create(
        createReceiptDto: CreateReceiptDto,
        userId: string
    ): Promise<POReceipt> {
        const transaction: Transaction = await this.sequelize.transaction();
        try {
            // Validate purchase order exists and is approved
            const purchaseOrder = await this.purchaseOrdersService.findOne(
                createReceiptDto.po_id,
                userId
            );
            if (
                purchaseOrder.status !== POStatus.APPROVED &&
                purchaseOrder.status !== POStatus.SENT
            ) {
                throw new BadRequestException(
                    'Can only receive items for approved or sent purchase orders'
                );
            }

            // Generate receipt number
            const receiptNumber = await this.generateReceiptNumber();

            // Create receipt
            const receipt = await this.receiptModel.create(
                {
                    ...(createReceiptDto as any),
                    receipt_number: receiptNumber,
                    userId // Add userId to receipt
                },
                { transaction }
            );

            // Process receipt items
            for (const itemDto of createReceiptDto.items) {
                // Validate PO item exists
                const poItem = await POItem.findByPk(itemDto.po_item_id);
                if (!poItem || poItem.po_id !== createReceiptDto.po_id) {
                    throw new BadRequestException(
                        `Invalid PO item ID: ${itemDto.po_item_id}`
                    );
                }

                // Check if quantity doesn't exceed ordered quantity
                const totalReceived =
                    poItem.received_quantity + itemDto.quantity_received;
                if (totalReceived > poItem.quantity) {
                    throw new BadRequestException(
                        `Cannot receive ${itemDto.quantity_received} items. Only ${poItem.quantity - poItem.received_quantity} remaining`
                    );
                }

                // Create receipt item
                await this.receiptItemModel.create(
                    {
                        receipt_id: receipt.id,
                        ...(itemDto as any),
                        userId // Add userId to receipt items
                    },
                    { transaction }
                );

                // Update PO item received quantity
                await poItem.update(
                    {
                        received_quantity: totalReceived
                    },
                    { transaction }
                );

                // Log the inventory update that would have been made
                const acceptedQuantity =
                    itemDto.quantity_received -
                    (itemDto.quantity_rejected || 0);
                if (acceptedQuantity > 0) {
                    console.log(
                        `Would update inventory for variant ${poItem.variant_id} by ${acceptedQuantity} units`
                    );
                }
            }

            // Check if PO is fully received
            await this.updatePurchaseOrderStatus(
                createReceiptDto.po_id,
                userId,
                transaction
            );

            await transaction.commit();
            return this.findOne(receipt.id, userId);
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    async findAll(userId: string): Promise<POReceipt[]> {
        return this.receiptModel.findAll({
            where: { userId },
            include: [POReceiptItem],
            order: [['created_at', 'DESC']]
        });
    }

    async findOne(id: string, userId: string): Promise<POReceipt> {
        const receipt = await this.receiptModel.findOne({
            where: { id, userId },
            include: [POReceiptItem]
        });
        if (!receipt) {
            throw new NotFoundException(`Receipt with ID ${id} not found`);
        }
        return receipt;
    }

    async findByPurchaseOrder(
        poId: string,
        userId: string
    ): Promise<POReceipt[]> {
        return this.receiptModel.findAll({
            where: { po_id: poId, userId },
            include: [POReceiptItem],
            order: [['created_at', 'DESC']]
        });
    }

    private async generateReceiptNumber(): Promise<string> {
        const today = new Date();
        const year = today.getFullYear();
        const month = String(today.getMonth() + 1).padStart(2, '0');
        const count = await this.receiptModel.count({
            where: {
                created_at: {
                    [Op.gte]: new Date(year, today.getMonth(), 1),
                    [Op.lt]: new Date(year, today.getMonth() + 1, 1)
                }
            }
        });
        return `REC-${year}${month}-${String(count + 1).padStart(4, '0')}`;
    }

    private async updatePurchaseOrderStatus(
        poId: string,
        userId: string,
        transaction: Transaction
    ): Promise<void> {
        const purchaseOrder = await this.purchaseOrdersService.findOne(
            poId,
            userId
        );

        // Check if all items are fully received
        let fullyReceived = true;
        let partiallyReceived = false;
        for (const item of purchaseOrder.items) {
            if (item.received_quantity < item.quantity) {
                fullyReceived = false;
            }
            if (item.received_quantity > 0) {
                partiallyReceived = true;
            }
        }

        let newStatus: POStatus;
        if (fullyReceived) {
            newStatus = POStatus.FULLY_RECEIVED;
        } else if (partiallyReceived) {
            newStatus = POStatus.PARTIALLY_RECEIVED;
        } else {
            return; // No status change needed
        }

        await purchaseOrder.update({ status: newStatus }, { transaction });
    }
}
