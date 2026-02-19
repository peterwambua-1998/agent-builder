import {
    Injectable,
    NotFoundException,
    BadRequestException,
    Inject,
    Logger
} from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/sequelize';
import type { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom, timeout, catchError } from 'rxjs';
import { of } from 'rxjs';
import type { Sequelize } from 'sequelize-typescript';
import { Return } from './models/return.model';
import { ReturnItem } from './models/return-item.model';
import { Order } from '../order/models/order.model';
import { OrderItem } from '../order/models/order-item.model';
import type { CreateReturnDto } from './dto/create-return.dto';
import { OrderTimeline } from '../order/models/order-timeline.model';
@Injectable()
export class ReturnsService {
    private readonly logger = new Logger(ReturnsService.name);

    constructor(
        @InjectModel(Return) private returnModel: typeof Return,
        @InjectModel(ReturnItem) private returnItemModel: typeof ReturnItem,
        @InjectModel(Order) private orderModel: typeof Order,
        @InjectModel(OrderItem) private orderItemModel: typeof OrderItem,
        @InjectModel(OrderTimeline)
        private orderTimelineModel: typeof OrderTimeline,
        @Inject('CATALOG_SERVICE')
        private readonly catalogClient: ClientProxy,
        @Inject('INVENTORY_SERVICE')
        private readonly inventoryClient: ClientProxy,
        @InjectConnection()
        private readonly sequelize: Sequelize
    ) {}

    private async getProductVariant(variantId: string): Promise<any> {
        try {
            const result = await firstValueFrom(
                this.catalogClient
                    .send('crm.catalog.get_product_variant_by_id', variantId)
                    .pipe(
                        timeout(5000),
                        catchError((error) => {
                            this.logger.error(
                                `Failed to get variant ${variantId}:`,
                                error
                            );
                            return of(null);
                        })
                    )
            );
            return result;
        } catch (error) {
            this.logger.error(`Error getting variant ${variantId}:`, error);
            return null;
        }
    }

    private async getProduct(productId: string): Promise<any> {
        try {
            const result = await firstValueFrom(
                this.catalogClient
                    .send('crm.catalog.get_product_by_id', productId)
                    .pipe(
                        timeout(5000),
                        catchError((error) => {
                            this.logger.error(
                                `Failed to get product ${productId}:`,
                                error
                            );
                            return of(null);
                        })
                    )
            );
            return result;
        } catch (error) {
            this.logger.error(`Error getting product ${productId}:`, error);
            return null;
        }
    }

    private async getInventoryStock(stockId: string): Promise<any> {
        try {
            const result = await firstValueFrom(
                this.inventoryClient
                    .send('crm.inventory.getStockById', { stockId })
                    .pipe(
                        timeout(5000),
                        catchError((error) => {
                            this.logger.error(
                                `Failed to get inventory stock ${stockId}:`,
                                error
                            );
                            return of(null);
                        })
                    )
            );
            return result;
        } catch (error) {
            this.logger.error(
                `Error getting inventory stock ${stockId}:`,
                error
            );
            return null;
        }
    }

    private async createStockMovement(
        projectId: string,
        data: any
    ): Promise<any> {
        console.log('data==', data);

        try {
            const result = await firstValueFrom(
                this.inventoryClient
                    .send('crm.inventory.createStockMovement', {
                        projectId,
                        data
                    })
                    .pipe(
                        timeout(10000),
                        catchError((error) => {
                            this.logger.error(
                                `Failed to create stock movement:`,
                                error
                            );
                            return of({ success: false, error: error.message });
                        })
                    )
            );
            return result;
        } catch (error) {
            this.logger.error(`Error creating stock movement:`, error);
            return { success: false, error: error.message };
        }
    }

    private async adjustInventoryStock(
        projectId: string,
        data: any
    ): Promise<any> {
        try {
            const result = await firstValueFrom(
                this.inventoryClient
                    .send('crm.inventory.adjustStock', {
                        projectId,
                        data
                    })
                    .pipe(
                        timeout(10000),
                        catchError((error) => {
                            this.logger.error(`Failed to adjust stock:`, error);
                            return of({ success: false, error: error.message });
                        })
                    )
            );
            return result;
        } catch (error) {
            this.logger.error(`Error adjusting stock:`, error);
            return { success: false, error: error.message };
        }
    }

    private async enrichReturnItemsWithCatalogData(
        returnItems: any[]
    ): Promise<any[]> {
        return Promise.all(
            returnItems.map(async (returnItem) => {
                const returnItemJson = returnItem.toJSON
                    ? returnItem.toJSON()
                    : returnItem;

                if (returnItemJson.orderItem) {
                    const [variant, product] = await Promise.all([
                        this.getProductVariant(
                            returnItemJson.orderItem.variantId
                        ),
                        this.getProduct(returnItemJson.orderItem.productId)
                    ]);

                    returnItemJson.orderItem.variant = variant || null;
                    returnItemJson.orderItem.product = product || null;
                }

                return returnItemJson;
            })
        );
    }

    async createReturn(
        orderId: string,
        createReturnDto: CreateReturnDto,
        userId: string
    ): Promise<Return> {
        const transaction = await this.sequelize.transaction();

        try {
            const { clientId, reason, notes, items } = createReturnDto;

            this.logger.log(
                `Creating return for order ${orderId} by user ${userId}:`,
                {
                    reason,
                    itemCount: items.length,
                    clientId
                }
            );

            // Find the order and verify user ownership
            const order = await this.orderModel.findOne({
                where: { id: orderId },
                include: [
                    { model: this.sequelize.models.Client, where: { userId } }
                ],
                transaction
            });

            if (!order) {
                throw new NotFoundException(
                    `Order with ID ${orderId} not found or not accessible`
                );
            }

            // Generate return number
            const returnNumber = `RET-${Date.now().toString().slice(-8)}`;

            // Create return record
            const returnRecord = await this.returnModel.create(
                {
                    orderId,
                    clientId: clientId || order.clientId,
                    returnNumber,
                    reason,
                    status: 'Pending',
                    notes
                },
                { transaction }
            );

            this.logger.log(`Created return record ${returnNumber}`);

            // Process each return item
            for (const item of items) {
                const { orderItemId, quantity, reason: itemReason } = item;

                // Find the order item (without external model includes)
                const orderItem = await this.orderItemModel.findOne({
                    where: { id: orderItemId, orderId },
                    transaction
                });

                if (!orderItem) {
                    throw new NotFoundException(
                        `Order item with ID ${orderItemId} not found in order ${orderId}`
                    );
                }

                // Validate return quantity
                if (quantity > orderItem.quantity) {
                    throw new BadRequestException(
                        `Cannot return ${quantity} items. Order item only contains ${orderItem.quantity} items.`
                    );
                }

                // Create return item record
                await this.returnItemModel.create(
                    {
                        returnId: returnRecord.id,
                        orderItemId,
                        quantity,
                        reason: itemReason || reason,
                        status: 'Pending'
                    },
                    { transaction }
                );

                this.logger.log(
                    `Created return item for ${quantity} units. Inventory will be updated upon approval.`
                );
            }

            await this.orderTimelineModel.create(
                {
                    orderId: order.id,
                    type: 'RETURN_CREATED',
                    title: 'Return was created',
                    performedBy: userId,
                    activityDate: new Date().toISOString()
                },
                { transaction }
            );

            await transaction.commit();

            this.logger.log(
                `Return ${returnNumber} processed successfully with ${items.length} items`
            );

            // Fetch the complete return record with related items
            const completeReturn = await this.returnModel.findByPk(
                returnRecord.id,
                {
                    include: [
                        {
                            model: ReturnItem,
                            as: 'returnItems',
                            include: [
                                {
                                    model: OrderItem
                                    // Remove external model includes - we'll enrich with microservice data
                                }
                            ]
                        }
                    ]
                }
            );

            if (!completeReturn) {
                throw new NotFoundException(
                    `Return with ID ${returnRecord.id} not found after creation`
                );
            }

            // Enrich with catalog data
            const completeReturnJson = completeReturn.toJSON();
            if (completeReturnJson.returnItems) {
                completeReturnJson.returnItems =
                    await this.enrichReturnItemsWithCatalogData(
                        completeReturnJson.returnItems
                    );
            }

            return completeReturnJson as Return;
        } catch (error) {
            console.log(error);

            await transaction.rollback();
            this.logger.error('Error creating return:', {
                orderId,
                userId,
                createReturnDto,
                error: error.message,
                timestamp: new Date().toISOString()
            });

            if (
                error instanceof NotFoundException ||
                error instanceof BadRequestException
            ) {
                throw error;
            }

            throw new BadRequestException(
                `Return creation failed: ${error.message}`
            );
        }
    }

    async findReturnsForOrder(orderId: string): Promise<Return[]> {
        try {
            this.logger.log(`Retrieving returns for order ${orderId} by user`);

            // Verify user has access to this order
            const order = await this.orderModel.findOne({
                where: { id: orderId }
            });

            if (!order) {
                throw new NotFoundException(
                    `Order with ID ${orderId} not found or not accessible`
                );
            }

            const returns = await this.returnModel.findAll({
                where: { orderId },
                include: [
                    {
                        model: ReturnItem,
                        as: 'returnItems',
                        include: [
                            {
                                model: OrderItem
                                // Remove external model includes - we'll enrich with microservice data
                            }
                        ]
                    }
                ],
                order: [['createdAt', 'DESC']]
            });

            // Enrich returns with catalog data
            const enrichedReturns = await Promise.all(
                returns.map(async (returnRecord) => {
                    const returnJson = returnRecord.toJSON();
                    if (returnJson.returnItems) {
                        returnJson.returnItems =
                            await this.enrichReturnItemsWithCatalogData(
                                returnJson.returnItems
                            );
                    }
                    return returnJson as Return;
                })
            );

            this.logger.log(
                `Found ${returns.length} returns for order ${orderId}`
            );
            return enrichedReturns;
        } catch (error) {
            this.logger.error('Error retrieving returns:', {
                orderId,
                error: error.message,
                timestamp: new Date().toISOString()
            });

            if (error instanceof NotFoundException) {
                throw error;
            }

            throw new BadRequestException(
                `Failed to retrieve returns: ${error.message}`
            );
        }
    }

    async findAllReturns(projectId: string, userId: string): Promise<Return[]> {
        try {
            this.logger.log(
                `Retrieving all returns for project ${projectId} by user ${userId}`
            );

            // Get all orders for this project/user
            const orders = await this.orderModel.findAll({
                where: { projectId },
                include: [
                    { model: this.sequelize.models.Client, where: { userId } }
                ]
            });

            const orderIds = orders.map((order) => order.id);

            if (orderIds.length === 0) {
                return [];
            }

            const returns = await this.returnModel.findAll({
                where: { orderId: orderIds },
                include: [
                    {
                        model: ReturnItem,
                        as: 'returnItems',
                        include: [
                            {
                                model: OrderItem
                            }
                        ]
                    },
                    {
                        model: this.sequelize.models.Order,
                        as: 'order'
                    },
                    {
                        model: this.sequelize.models.Client,
                        as: 'client',
                        include: [
                            {
                                model: this.sequelize.models.Contact,
                                as: 'contacts'
                            }
                        ]
                    }
                ],
                order: [['createdAt', 'DESC']]
            });

            // Enrich returns with catalog data
            const enrichedReturns = await Promise.all(
                returns.map(async (returnRecord) => {
                    const returnJson = returnRecord.toJSON();
                    if (returnJson.returnItems) {
                        returnJson.returnItems =
                            await this.enrichReturnItemsWithCatalogData(
                                returnJson.returnItems
                            );
                    }
                    return returnJson as Return;
                })
            );

            this.logger.log(
                `Found ${returns.length} returns for project ${projectId}`
            );
            return enrichedReturns;
        } catch (error) {
            this.logger.error('Error retrieving all returns:', {
                projectId,
                userId,
                error: error.message,
                timestamp: new Date().toISOString()
            });

            throw new BadRequestException(
                `Failed to retrieve returns: ${error.message}`
            );
        }
    }

    async findReturnById(returnId: string): Promise<Return> {
        try {
            this.logger.log(`Retrieving return ${returnId}`);

            const returnRecord = await this.returnModel.findByPk(returnId, {
                include: [
                    {
                        model: ReturnItem,
                        as: 'returnItems',
                        include: [
                            {
                                model: OrderItem
                            }
                        ]
                    },
                    {
                        model: this.sequelize.models.Order,
                        as: 'order'
                    },
                    {
                        model: this.sequelize.models.Client,
                        as: 'client',
                        include: [
                            {
                                model: this.sequelize.models.Contact,
                                as: 'contacts'
                            }
                        ]
                    }
                ]
            });

            if (!returnRecord) {
                throw new NotFoundException(
                    `Return with ID ${returnId} not found`
                );
            }

            // Enrich with catalog data
            const returnJson = returnRecord.toJSON();
            if (returnJson.returnItems) {
                returnJson.returnItems =
                    await this.enrichReturnItemsWithCatalogData(
                        returnJson.returnItems
                    );
            }

            this.logger.log(`Retrieved return ${returnRecord.returnNumber}`);
            return returnJson as Return;
        } catch (error) {
            this.logger.error('Error retrieving return:', {
                returnId,
                error: error.message,
                timestamp: new Date().toISOString()
            });

            if (error instanceof NotFoundException) {
                throw error;
            }

            throw new BadRequestException(
                `Failed to retrieve return: ${error.message}`
            );
        }
    }

    async approveReturn(returnId: string, userId: string): Promise<Return> {
        const transaction = await this.sequelize.transaction();

        try {
            this.logger.log(`Approving return ${returnId} by user ${userId}`);

            // Find the return with all related data
            const returnRecord = await this.returnModel.findByPk(returnId, {
                include: [
                    {
                        model: ReturnItem,
                        as: 'returnItems',
                        include: [
                            {
                                model: OrderItem,
                                as: 'orderItem'
                            }
                        ]
                    },
                    {
                        model: Order,
                        as: 'order'
                    }
                ]
            });

            console.log('returnRecord', JSON.stringify(returnRecord, null, 2));

            if (!returnRecord) {
                throw new NotFoundException(
                    `Return with ID ${returnId} not found`
                );
            }

            if (returnRecord.status !== 'Pending') {
                throw new BadRequestException(
                    `Return ${returnRecord.returnNumber} is not in Pending status. Current status: ${returnRecord.status}`
                );
            }

            const order = returnRecord.order;
            if (!order) {
                throw new NotFoundException(
                    `Order not found for return ${returnRecord.returnNumber}`
                );
            }

            // Update return status
            await returnRecord.update(
                {
                    status: 'Approved'
                },
                { transaction }
            );

            // Process inventory updates for each return item
            for (const returnItem of returnRecord.returnItems) {
                console.log('RETURN ITEM', JSON.stringify(returnItem, null, 2));

                let orderItem = await this.orderItemModel.findByPk(
                    returnItem.orderItemId
                );

                if (!orderItem) {
                    throw new NotFoundException(
                        `Order item not found for return item ${returnItem.id}`
                    );
                }

                // Update return item status
                await returnItem.update(
                    {
                        status: 'Approved'
                    },
                    { transaction }
                );

                // Create stock movement via inventory service
                const stockMovementResult = await this.createStockMovement(
                    order.projectId,
                    {
                        variant_id: orderItem.variantId,
                        inventoryStockId: orderItem.inventoryStockId,
                        quantity: Number.parseInt(
                            returnItem.quantity.toString()
                        ),
                        reference_type: 'return',
                        reference_id: returnRecord.id,
                        notes: `Return ${returnRecord.returnNumber} approved - ${returnItem.reason}`,
                        created_by: userId
                    }
                );

                if (!stockMovementResult.success) {
                    throw new BadRequestException(
                        `Failed to create stock movement: ${stockMovementResult.error}`
                    );
                }

                // Get current inventory stock via inventory service
                const inventoryStockRes = await this.getInventoryStock(
                    orderItem.inventoryStockId
                );
                if (!inventoryStockRes) {
                    throw new NotFoundException(
                        `Inventory stock with ID ${orderItem.inventoryStockId} not found`
                    );
                }

                let inventoryStock = inventoryStockRes.data;

                // Update inventory stock via inventory service
                const newQuantity =
                    Number.parseInt(inventoryStock.quantity.toString()) +
                    Number.parseInt(returnItem.quantity.toString());

                const adjustResult = await this.adjustInventoryStock(
                    order.projectId,
                    {
                        variant_id: orderItem.variantId,
                        location_id: inventoryStock.locationId,
                        adjustment: newQuantity,
                        reason: `Return ${returnRecord.returnNumber} approved - ${returnItem.reason}`,
                        reference_type: 'return',
                        reference_id: returnRecord.id
                    }
                );

                if (!adjustResult.success) {
                    throw new BadRequestException(
                        `Failed to adjust inventory stock: ${adjustResult.error}`
                    );
                }

                this.logger.log(
                    `Returned ${returnItem.quantity} items to inventory. New stock level: ${newQuantity}`
                );
            }

            await this.orderTimelineModel.create(
                {
                    orderId: order.id,
                    type: 'RETURN_APPROVED',
                    title: 'Return was approved',
                    performedBy: userId,
                    activityDate: new Date().toISOString()
                },
                { transaction }
            );

            await transaction.commit();

            this.logger.log(
                `Return ${returnRecord.returnNumber} approved successfully with ${returnRecord.returnItems.length} items returned to inventory`
            );

            // Fetch the updated return
            return await this.findReturnById(returnId);
        } catch (error) {
            await transaction.rollback();
            this.logger.error('Error approving return:', {
                returnId,
                userId,
                error: error.message,
                timestamp: new Date().toISOString()
            });

            if (
                error instanceof NotFoundException ||
                error instanceof BadRequestException
            ) {
                throw error;
            }

            throw new BadRequestException(
                `Failed to approve return: ${error.message}`
            );
        }
    }

    async rejectReturn(
        returnId: string,
        userId: string,
        rejectionReason?: string
    ): Promise<Return> {
        const transaction = await this.sequelize.transaction();

        try {
            this.logger.log(`Rejecting return ${returnId} by user ${userId}`);

            // Find the return with all related data
            const returnRecord = await this.returnModel.findByPk(returnId, {
                include: [
                    {
                        model: ReturnItem,
                        as: 'returnItems'
                    }
                ],
                transaction
            });

            if (!returnRecord) {
                throw new NotFoundException(
                    `Return with ID ${returnId} not found`
                );
            }

            if (returnRecord.status !== 'Pending') {
                throw new BadRequestException(
                    `Return ${returnRecord.returnNumber} is not in Pending status. Current status: ${returnRecord.status}`
                );
            }

            // Update return status
            await returnRecord.update(
                {
                    status: 'Rejected',
                    notes: rejectionReason
                        ? `${returnRecord.notes || ''}\n\nRejection reason: ${rejectionReason}`.trim()
                        : returnRecord.notes
                },
                { transaction }
            );

            // Update all return items status
            for (const returnItem of returnRecord.returnItems) {
                await returnItem.update(
                    {
                        status: 'Rejected'
                    },
                    { transaction }
                );
            }

            console.log('return record');

            await this.orderTimelineModel.create(
                {
                    orderId: returnRecord.orderId,
                    type: 'RETURN_APPROVED',
                    title: 'Return was approved',
                    performedBy: userId,
                    activityDate: new Date().toISOString()
                },
                { transaction }
            );

            await transaction.commit();

            this.logger.log(
                `Return ${returnRecord.returnNumber} rejected successfully`
            );

            // Fetch the updated return
            return await this.findReturnById(returnId);
        } catch (error) {
            await transaction.rollback();
            this.logger.error('Error rejecting return:', {
                returnId,
                userId,
                error: error.message,
                timestamp: new Date().toISOString()
            });

            if (
                error instanceof NotFoundException ||
                error instanceof BadRequestException
            ) {
                throw error;
            }

            throw new BadRequestException(
                `Failed to reject return: ${error.message}`
            );
        }
    }
}
