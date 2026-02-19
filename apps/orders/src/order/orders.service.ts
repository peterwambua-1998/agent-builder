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
import { Op } from 'sequelize';
import { Order } from './models/order.model';
import { OrderItem } from './models/order-item.model';
import { Invoice } from '../invoices/models/invoice.model';
import { Client } from '../clients/clients.model';
import { Contact } from '../contacts/contacts.model';
import type { CreateOrderDto } from './dto/create-order.dto';
import type { QueryOrdersDto } from './dto/query-orders.dto';
import { EmailService } from '../services/email.service';
import { client } from 'telegram';
import { OrderTimeline } from './models/order-timeline.model';
import { ContactsService } from '../contacts/contacts.service';

@Injectable()
export class OrdersService {
    private readonly logger = new Logger(OrdersService.name);

    constructor(
        @InjectModel(Order)
        private orderModel: typeof Order,

        @InjectModel(OrderItem)
        private orderItemModel: typeof OrderItem,

        @InjectModel(Invoice)
        private invoiceModel: typeof Invoice,

        @InjectModel(Client)
        private clientModel: typeof Client,

        @InjectModel(Contact)
        private contactModel: typeof Contact,

        @InjectModel(OrderTimeline)
        private orderTimelineModel: typeof OrderTimeline,

        @Inject('CATALOG_SERVICE')
        private readonly catalogClient: ClientProxy,

        @Inject('INVENTORY_SERVICE')
        private readonly inventoryClient: ClientProxy,

        @Inject('PAYMENTS_SERVICE')
        private readonly paymentsClient: ClientProxy,

        @InjectConnection()
        private sequelize: Sequelize,

        private readonly emailService: EmailService,

        private readonly contactService: ContactsService
    ) { }

    private async generateOrderNumber(): Promise<string> {
        const prefix = 'ORD';
        const date = new Date().toISOString().slice(2, 10).replace(/-/g, '');
        const random = Math.floor(Math.random() * 10000)
            .toString()
            .padStart(4, '0');
        return `${prefix}-${date}-${random}`;
    }

    private async generateInvoiceNumber(): Promise<string> {
        const prefix = 'INV';
        const date = new Date().toISOString().slice(2, 10).replace(/-/g, '');
        const random = Math.floor(Math.random() * 10000)
            .toString()
            .padStart(4, '0');
        return `${prefix}-${date}-${random}`;
    }

    private async validateProject(projectId: string): Promise<boolean> {
        try {
            const result = await firstValueFrom(
                this.catalogClient
                    .send('crm.catalog.validate_project', { projectId })
                    .pipe(
                        timeout(5000),
                        catchError((error) => {
                            this.logger.error(
                                `Failed to validate project ${projectId}:`,
                                error
                            );
                            return of({ exists: false, valid: false });
                        })
                    )
            );
            return result.exists && result.valid;
        } catch (error) {
            this.logger.error(`Error validating project ${projectId}:`, error);
            return false;
        }
    }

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

    private async getAvailableStocksForVariant(
        projectId: string,
        variantId: string,
        userId: string
    ): Promise<any> {
        try {
            const result = await firstValueFrom(
                this.inventoryClient
                    .send('crm.inventory.getAvailableStocksForVariant', {
                        projectId,
                        variantId,
                        userId
                    })
                    .pipe(
                        timeout(5000),
                        catchError((error) => {
                            this.logger.error(
                                `Failed to get available stocks for variant ${variantId}:`,
                                error
                            );
                            return of({ success: false, data: [] });
                        })
                    )
            );
            return result;
        } catch (error) {
            this.logger.error(
                `Error getting available stocks for variant ${variantId}:`,
                error
            );
            return { success: false, data: [] };
        }
    }

    private async reserveInventoryStock(
        inventoryStockId: string,
        quantity: number,
        reason?: string
    ): Promise<any> {
        try {
            const result = await firstValueFrom(
                this.inventoryClient
                    .send('crm.inventory.reserveStockById', {
                        stockId: inventoryStockId,
                        quantity,
                        reason
                    })
                    .pipe(
                        timeout(10000),
                        catchError((error) => {
                            this.logger.error(
                                `Failed to reserve stock:`,
                                error
                            );
                            return of({ success: false, error: error.message });
                        })
                    )
            );
            console.log('reserve order', result);

            return result;
        } catch (error) {
            this.logger.error(`Error reserving stock:`, error);
            return { success: false, error: error.message };
        }
    }

    async releaseInventoryStock(
        inventoryStockId: string,
        quantity: number,
        reason?: string
    ): Promise<any> {
        try {
            const result = await firstValueFrom(
                this.inventoryClient
                    .send('crm.inventory.releaseReservedStock', {
                        inventoryStockId,
                        quantity,
                        reason
                    })
                    .pipe(
                        timeout(10000),
                        catchError((error) => {
                            this.logger.error(
                                `Failed to release stock:`,
                                error
                            );
                            return of({ success: false, error: error.message });
                        })
                    )
            );
            console.log('release reserved result', result);

            return result;
        } catch (error) {
            this.logger.error(`Error releasing stock:`, error);
            return { success: false, error: error.message };
        }
    }

    private async createStockMovement(
        projectId: string,
        data: any
    ): Promise<any> {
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
        userId: string,
        data: any
    ): Promise<any> {
        try {
            const result = await firstValueFrom(
                this.inventoryClient
                    .send('crm.inventory.adjustStock', {
                        projectId,
                        data,
                        userId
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

    private async getPaymentsByInvoiceId(invoiceId: string): Promise<any[]> {
        try {
            const result = await firstValueFrom(
                this.paymentsClient
                    .send('crm.payments.findByInvoiceId', { invoiceId })
                    .pipe(
                        timeout(5000),
                        catchError((error) => {
                            this.logger.error(
                                `Failed to get payments for invoice ${invoiceId}:`,
                                error
                            );
                            return of({
                                success: false,
                                data: { payments: [] }
                            });
                        })
                    )
            );
            return result?.data?.payments || [];
        } catch (error) {
            this.logger.error(
                `Error getting payments for invoice ${invoiceId}:`,
                error
            );
            return [];
        }
    }

    async createOrder(
        projectId: string,
        createOrderDto: any,
        userId?: string
    ): Promise<{ order: Order; invoice?: Invoice }> {
        if (!userId) {
            throw new BadRequestException('User ID is required');
        }
        const transaction = await this.sequelize.transaction();

        try {
            const {
                clientId,
                contactId,
                newContact,
                newClient,
                items,
                generateInvoice = true,
                ...orderData
            } = createOrderDto;

            let finalClientId = clientId;
            let finalContactId = contactId;

            console.log(JSON.stringify(createOrderDto, null, 2));

            if (newClient && newContact) {
                const newClientData = await this.clientModel.create(
                    {
                        userId,
                        projectId,
                        ...newClient
                    },
                    { transaction }
                );

                finalClientId = newClientData.id;

                const contact = await this.contactModel.create(
                    {
                        userId,
                        projectId,
                        clientId: newClientData.id,
                        name: newContact.name,
                        phone: newContact.phone,
                        email: newContact.email,
                        physicalAddress: newContact.physicalAddress,
                        preferredContactChannel:
                            newContact.preferredContactChannel || 'Email',
                        lastInteractionDate:
                            newContact.lastInteractionDate || new Date(),
                        source: newContact.source || 'website'
                    },
                    { transaction }
                );

                finalContactId = contact.id;
            } else if (clientId && newContact) {
                const client = await this.clientModel.findByPk(finalClientId);
                if (!client) {
                    throw new NotFoundException('Client not found');
                }

                const contact = await this.contactModel.create(
                    {
                        userId,
                        projectId,
                        clientId: client.id,
                        name: newContact.name,
                        phone: newContact.phone,
                        email: newContact.email,
                        physicalAddress: newContact.physicalAddress,
                        preferredContactChannel:
                            newContact.preferredContactChannel || 'Email',
                        lastInteractionDate:
                            newContact.lastInteractionDate || new Date(),
                        source: newContact.source || 'website'
                    },
                    { transaction }
                );

                finalContactId = contact.id;
            }

            // Generate order number
            const orderNumber = await this.generateOrderNumber();

            // Calculate order totals
            let subtotal = 0;
            let vatAmount = 0;
            const orderItems: Array<{
                variantId: string;
                productId: string;
                inventoryStockId: string;
                quantity: number;
                unitPrice: number;
                subtotal: number;
                taxAmount: number;
                discountAmount: number;
                totalAmount: number;
                startDate?: any;
                endDate?: any;
                isBookable: boolean;
            }> = [];

            // Process each item and check inventory via microservices
            for (const item of items) {
                const { variantId, quantity, isBookable, inventoryStockId, startDate, endDate, productSlotId } = item;

                // Get variant from catalog service
                const variant = await this.getProductVariant(variantId);
                if (!variant) {
                    throw new NotFoundException(
                        `Variant with ID ${variantId} not found`
                    );
                }

                // Get inventory stock from inventory service
                let inventoryStock: any
                if (!isBookable) {
                    inventoryStock =
                        await this.getInventoryStock(inventoryStockId);
                    if (!inventoryStock) {
                        throw new NotFoundException(
                            `Inventory stock with ID ${inventoryStockId} not found`
                        );
                    }
                }

                let availableQuantity: any;
                if (isBookable) {
                    availableQuantity = quantity
                } else {
                    // Check available quantity
                    availableQuantity =
                        Number(inventoryStock.quantity) -
                        Number(inventoryStock.reservedQuantity);
                    if (availableQuantity < Number(quantity)) {
                        throw new BadRequestException(
                            `Not enough stock for variant ${variant.sku} at selected location. Available: ${availableQuantity}, Requested: ${quantity}`
                        );
                    }
                }

                // Calculate item price
                // const basePrice = variant.product?.basePrice || variant.basePrice || 0;
                // const priceAdjustment = variant.priceAdjustment || 0;
                const unitPrice =
                    Number(variant.product.basePrice) +
                    Number(variant.priceAdjustment || 0);
                const itemSubtotal = unitPrice * Number(quantity);
                const itemVat = itemSubtotal * 0.16; // 16% VAT

                subtotal += itemSubtotal;
                vatAmount += itemVat;

                orderItems.push({
                    variantId,
                    productId: variant.productId || variant.product?.id,
                    inventoryStockId,
                    quantity,
                    unitPrice,
                    subtotal: itemSubtotal,
                    taxAmount: itemVat,
                    discountAmount: 0,
                    totalAmount: itemSubtotal + itemVat,
                    startDate,
                    endDate,
                    productSlotId, // Include productSlotId
                    isBookable
                } as any);

                if (!isBookable) {
                    // Reserve inventory via inventory service
                    const reserveResult = await this.reserveInventoryStock(
                        inventoryStockId,
                        Number(quantity),
                        `Order ${orderNumber}`
                    );

                    if (!reserveResult.success) {
                        throw new BadRequestException(
                            `Failed to reserve inventory: ${reserveResult.error}`
                        );
                    }
                }


                // Book slot if applicable
                if (productSlotId || (startDate && endDate)) {
                    try {
                        const bookResult = await firstValueFrom(
                            this.catalogClient.send('crm.catalog.book_slot', {
                                slotId: productSlotId,
                                bookedBy: finalContactId,
                                productId: item.productId,
                                startDate,
                                endDate
                            })
                        );
                        if (!bookResult) {
                            throw new Error('Slot booking failed');
                        }
                    } catch (error) {
                        console.log('error===', error)
                        // // Rollback reserved inventory if slot booking fails
                        // await this.releaseInventoryStock(
                        //     inventoryStockId,
                        //     Number(quantity),
                        //     `Order ${orderNumber} failed`
                        // );
                        throw new BadRequestException(
                            `Failed to book slot: ${error.message}`
                        );
                    }
                }
            }

            const shippingAmount = 0;
            const totalAmount = subtotal + vatAmount + shippingAmount;

            // Create the order
            const order = await this.orderModel.create(
                {
                    orderNumber,
                    clientId: finalClientId,
                    projectId,
                    orderDate: '2026-01-29 16:22:04.392+03',
                    status: 'Active',
                    paymentStatus: 'Unpaid',
                    subtotal,
                    vatAmount,
                    shippingAmount,
                    discountAmount: 0,
                    totalAmount,
                    currencyId: 0,
                    ...orderData
                },
                { transaction }
            );

            // Create order items
            for (const item of orderItems) {
                await this.orderItemModel.create(
                    {
                        ...item,
                        orderId: order.id
                    },
                    { transaction }
                );

                if (!item.isBookable) {
                    // Create stock movement via inventory service
                    await this.createStockMovement(projectId, {
                        variant_id: item.variantId,
                        inventoryStockId: item.inventoryStockId,
                        quantity: -Number(item.quantity),
                        reference_type: 'order',
                        reference_id: order.id,
                        notes: `Order ${orderNumber}`,
                        created_by: userId
                    });

                    // Adjust inventory stock via inventory service
                    const inventoryStockRes = await this.getInventoryStock(
                        item.inventoryStockId
                    );

                    const inventoryStock = inventoryStockRes.data;

                    await this.adjustInventoryStock(projectId, userId, {
                        variant_id: item.variantId,
                        location_id: inventoryStock.locationId,
                        adjustment:
                            Number(inventoryStock.quantity) - Number(item.quantity),
                        reason: `Order : ${orderNumber}`,
                        reference_type: 'sales_order',
                        reference_id: order.id
                    });
                }
            }

            // Generate invoice if required
            let invoice: Invoice | undefined = undefined;
            if (generateInvoice) {
                const invoiceNumber = await this.generateInvoiceNumber();
                const invoiceDate = new Date();
                const dueDate = new Date();
                dueDate.setDate(dueDate.getDate() + 30);

                invoice = await this.invoiceModel.create(
                    {
                        invoiceNumber,
                        orderId: order.id,
                        clientId: finalClientId,
                        projectId,
                        invoiceDate,
                        dueDate,
                        subtotal,
                        taxAmount: vatAmount,
                        shippingAmount,
                        discountAmount: 0,
                        totalAmount,
                        paymentStatus: 'Unpaid',
                        notes: `Invoice for order ${orderNumber}`
                    },
                    { transaction }
                );
            }

            // Create activity
            await this.orderTimelineModel.create(
                {
                    orderId: order.id,
                    type: 'ORDER_CREATED',
                    title: 'Order was created',
                    performedBy: userId,
                    activityDate: new Date().toISOString()
                },
                { transaction }
            );

            // Create activity
            await this.orderTimelineModel.create(
                {
                    orderId: order.id,
                    type: 'INVOICE_CREATED',
                    title: 'Invoice was created',
                    performedBy: userId,
                    activityDate: new Date().toISOString()
                },
                { transaction }
            );

            await transaction.commit();

            return {
                order: order.get({ plain: true }),
                invoice: invoice ? invoice.get({ plain: true }) : undefined
            };
        } catch (error) {
            console.log(error);

            await transaction.rollback();
            this.logger.error('Error creating order:', {
                projectId,
                clientId: createOrderDto.clientId,
                itemCount: createOrderDto.items?.length || 0,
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
                `Order creation failed: ${error.message}`
            );
        }
    }

    /**
     * Create order from checkout - resolves inventory stock IDs from variant IDs
     * This method is specifically for checkout flow where cart items only have variantId
     */
    async createOrderFromCheckout(
        projectId: string,
        createOrderDto: any,
        userId: string
    ): Promise<{ order: Order; invoice?: Invoice }> {
        try {
            this.logger.log('Creating order from checkout', {
                projectId,
                userId,
                itemCount: createOrderDto.items?.length
            });

            console.log(createOrderDto);

            const { items, ...restOrderData } = createOrderDto;

            // Enrich cart items with inventory stock IDs
            const enrichedItems = await Promise.all(
                items.map(async (item: any) => {
                    const { variantId, quantity } = item;

                    this.logger.log(
                        `Resolving inventory stock for variant ${variantId}, quantity: ${quantity}`
                    );

                    // check if product is bookable
                    const variant = await this.getProductVariant(variantId);
                    if (!variant) {
                        throw new NotFoundException(
                            `Variant with ID ${variantId} not found`
                        );
                    }

                    let isBookable = variant.product.isBookable;

                    if (isBookable) {
                        return {
                            ...item,
                            isBookable: true,
                            inventoryStockId: null
                        }
                    }
                    // Get available stocks for this variant
                    const stocksResult =
                        await this.getAvailableStocksForVariant(
                            projectId,
                            variantId,
                            userId
                        );

                    if (!stocksResult.success || !stocksResult.data?.length) {
                        throw new BadRequestException(
                            `No available stock found for variant ${variantId}`
                        );
                    }

                    // Pick the first available stock (sorted by available quantity descending)
                    const selectedStock = stocksResult.data[0];

                    // Check if selected stock has enough quantity
                    if (selectedStock.availableQuantity < quantity) {
                        throw new BadRequestException(
                            `Insufficient stock for variant ${variantId}. Available: ${selectedStock.availableQuantity}, Requested: ${quantity}`
                        );
                    }

                    this.logger.log(
                        `Selected stock ${selectedStock.id} for variant ${variantId} with available quantity: ${selectedStock.availableQuantity}`
                    );

                    // Return enriched item with inventoryStockId
                    return {
                        isBookable: false,
                        ...item,
                        inventoryStockId: selectedStock.id
                    };
                })
            );

            this.logger.log(
                `Successfully resolved inventory stocks for ${enrichedItems.length} items`
            );

            // Call the existing createOrder method with enriched items
            return await this.createOrder(
                projectId,
                {
                    ...restOrderData,
                    items: enrichedItems
                },
                userId
            );
        } catch (error) {
            this.logger.error('Error creating order from checkout:', {
                projectId,
                userId,
                error: error.message
            });

            if (
                error instanceof NotFoundException ||
                error instanceof BadRequestException
            ) {
                throw error;
            }

            throw new BadRequestException(
                `Failed to create order from checkout: ${error.message}`
            );
        }
    }

    async findAll(projectId: string, queryDto: QueryOrdersDto) {
        const {
            page = 1,
            limit = 10,
            status,
            clientId,
            startDate,
            endDate,
            search
        } = queryDto;
        const offset = (page - 1) * limit;
        const where: any = { projectId };

        if (status) where.status = status;
        if (clientId) where.clientId = clientId;

        if (startDate && endDate) {
            where.orderDate = {
                [Op.between]: [new Date(startDate), new Date(endDate)]
            };
        } else if (startDate) {
            where.orderDate = {
                [Op.gte]: new Date(startDate)
            };
        } else if (endDate) {
            where.orderDate = {
                [Op.lte]: new Date(endDate)
            };
        }

        if (search) {
            where[Op.or] = [{ orderNumber: { [Op.iLike]: `%${search}%` } }];
        }

        const { count, rows: orders } = await this.orderModel.findAndCountAll({
            where,
            include: [
                {
                    model: Client,
                    include: [
                        {
                            model: Contact,
                            limit: 1,
                            order: [['createdAt', 'DESC']]
                        }
                    ]
                },
                {
                    model: OrderItem
                    // Remove Product, ProductVariant, and InventoryStock includes
                    // We'll fetch this data separately via microservices
                }
            ],
            order: [['createdAt', 'DESC']],
            limit: Number.parseInt(limit.toString()),
            offset: Number.parseInt(offset.toString())
        });

        // Enrich orders with data from microservices
        const enrichedOrders = await Promise.all(
            orders.map(async (order) => {
                const orderJson = order.toJSON();

                // Enrich order items with variant and product data
                if (orderJson.orderItems && orderJson.orderItems.length > 0) {
                    const enrichedItems = await Promise.all(
                        orderJson.orderItems.map(async (item: any) => {
                            const [variant, inventoryStock] = await Promise.all(
                                [
                                    this.getProductVariant(item.variantId),
                                    this.getInventoryStock(
                                        item.inventoryStockId
                                    )
                                ]
                            );

                            return {
                                ...item,
                                variant: variant || null,
                                inventoryStock: inventoryStock || null
                            };
                        })
                    );
                    orderJson.orderItems = enrichedItems;
                }

                return orderJson;
            })
        );

        return {
            orders: enrichedOrders,
            pagination: {
                total: count,
                page: Number.parseInt(page.toString()),
                limit: Number.parseInt(limit.toString()),
                pages: Math.ceil(count / limit)
            }
        };
    }

    async findOne(id: string): Promise<any> {
        const order = await this.orderModel.findByPk(id, {
            include: [
                {
                    model: Client,
                    include: [
                        {
                            model: Contact,
                            limit: 1,
                            order: [['createdAt', 'DESC']]
                        }
                    ]
                },
                {
                    model: OrderItem
                    // Remove Product, ProductVariant, and InventoryStock includes
                },
                {
                    model: Invoice
                },
                {
                    model: OrderTimeline
                }
            ]
        });

        if (!order) {
            throw new NotFoundException('Order not found');
        }

        const orderJson = order.toJSON();

        // Enrich order items with data from microservices
        if (orderJson.orderItems && orderJson.orderItems.length > 0) {
            const enrichedItems = await Promise.all(
                orderJson.orderItems.map(async (item: any) => {
                    const [variant, inventoryStock] = await Promise.all([
                        this.getProductVariant(item.variantId),
                        this.getInventoryStock(item.inventoryStockId)
                    ]);

                    return {
                        ...item,
                        variant: variant || null,
                        inventoryStock: inventoryStock || null
                    };
                })
            );
            orderJson.orderItems = enrichedItems;
        }

        // Enrich invoices with payments from payments microservice
        if (orderJson.invoices && orderJson.invoices.length > 0) {
            const enrichedInvoices = await Promise.all(
                orderJson.invoices.map(async (invoice: any) => {
                    const payments = await this.getPaymentsByInvoiceId(
                        invoice.id
                    );
                    return {
                        ...invoice,
                        payments: payments || []
                    };
                })
            );
            orderJson.invoices = enrichedInvoices;
        }

        return orderJson;
    }

    async cancelOrder(id: string, userId?: string): Promise<Order> {
        const transaction = await this.sequelize.transaction();

        if (!userId) {
            throw new BadRequestException('User ID is required');
        }

        try {
            const order = await this.orderModel.findByPk(id, {
                include: [{ model: OrderItem }],
                transaction
            });

            if (!order) {
                throw new NotFoundException('Order not found');
            }

            if (order.status !== 'Pending') {
                throw new BadRequestException(
                    `Cannot cancel order with status: ${order.status}. Only 'Pending' orders can be canceled.`
                );
            }

            // Restore inventory for each order item via inventory service
            for (const item of order.orderItems) {
                // Create stock movement for cancellation
                await this.createStockMovement(order.projectId, {
                    variant_id: item.variantId,
                    inventoryStockId: item.inventoryStockId,
                    quantity: Number(item.quantity),
                    reference_type: 'order_cancel',
                    reference_id: order.id,
                    notes: `Canceled order ${order.orderNumber}`,
                    created_by: userId
                });

                // Get current inventory stock
                const inventoryStock = await this.getInventoryStock(
                    item.inventoryStockId
                );
                if (!inventoryStock) {
                    this.logger.warn(
                        `Inventory stock ${item.inventoryStockId} not found during cancellation`
                    );
                    continue;
                }

                // Access the nested data property for inventoryStock
                const stockQuantity = Number(inventoryStock.data.quantity);
                const itemQuantity = Number(item.quantity); // or item.dataValues.quantity

                const adjustmentAmount = stockQuantity + itemQuantity;

                // Adjust inventory stock to restore quantity
                await this.adjustInventoryStock(order.projectId, userId, {
                    variant_id: item.variantId,
                    location_id: inventoryStock.data.locationId, // Also fix this
                    adjustment: adjustmentAmount,
                    reason: `Order cancellation: ${order.orderNumber}`,
                    reference_type: 'order_cancel',
                    reference_id: order.id
                });

                // Release reserved stock
                await this.releaseInventoryStock(
                    item.inventoryStockId,
                    Number(item.quantity),
                    `Order ${order.orderNumber} canceled`
                );
            }

            // Update order status
            await order.update(
                {
                    status: 'Canceled',
                    notes: order.notes
                        ? `${order.notes}\nCanceled on ${new Date().toISOString()}`
                        : `Canceled on ${new Date().toISOString()}`
                },
                { transaction }
            );

            // Update related invoice if exists
            const invoice = await this.invoiceModel.findOne({
                where: { orderId: order.id },
                transaction
            });

            if (invoice) {
                await invoice.update(
                    {
                        paymentStatus: 'Canceled',
                        notes: invoice.notes
                            ? `${invoice.notes}\nCanceled due to order cancellation`
                            : 'Canceled due to order cancellation'
                    },
                    { transaction }
                );
            }

            await this.orderTimelineModel.create(
                {
                    orderId: order.id,
                    type: 'ORDER_DOWNLOADED',
                    title: 'Order has been downloaded',
                    performedBy: userId,
                    activityDate: new Date().toISOString()
                },
                { transaction }
            );

            await transaction.commit();
            return order;
        } catch (error) {
            await transaction.rollback();
            this.logger.error('Error canceling order:', {
                orderId: id,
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
                `Order cancellation failed: ${error.message}`
            );
        }
    }

    async inupdatePayamntStatus(data: { orderId: string; status: string }) {
        try {
            const order = await this.orderModel.findByPk(data.orderId);

            if (!order) {
                throw new NotFoundException('order not found');
            }
            await order.update({
                paymentStatus: data.status
            });

            // Create activity
            await this.orderTimelineModel.create({
                orderId: order.id,
                type: 'ORDER_PAYMENT',
                title: 'Order payment created',
                description:
                    'payment of order was created. Status ' + data.status + '.',
                activityDate: new Date().toISOString()
            });

            return { success: true };
        } catch (error) {
            console.log('order status update error: ', error);
            throw error;
        }
    }

    async sendInvoiceEmail(data: {
        orderId: string;
        contactEmail: string;
    }): Promise<{ success: boolean; message?: string; error?: string }> {
        try {
            this.logger.log(
                `Sending invoice email for order ${data.orderId} to ${data.contactEmail}`
            );

            // Fetch order with invoice and client details
            const order = await this.orderModel.findByPk(data.orderId, {
                include: [
                    {
                        model: Invoice,
                        as: 'invoices'
                    },
                    {
                        model: Client,
                        as: 'client'
                    }
                ]
            });

            if (!order) {
                throw new NotFoundException(
                    `Order with ID ${data.orderId} not found`
                );
            }

            if (!order.invoices || order.invoices.length === 0) {
                throw new BadRequestException(
                    'No invoice found for this order'
                );
            }

            const invoice = order.invoices[0];
            const client = order.client;

            // Convert to JSON to handle Sequelize model arrays properly
            const clientJson = client.toJSON ? client.toJSON() : client;
            const contact = clientJson?.contacts?.find(
                (c: any) => c.email === data.contactEmail
            );

            if (!contact) {
                throw new NotFoundException(
                    `Contact with email ${data.contactEmail} not found`
                );
            }

            // Send the invoice email
            const emailResult = await this.emailService.sendInvoiceEmail({
                to: data.contactEmail,
                invoiceNumber: invoice.invoiceNumber,
                invoiceDate: invoice.invoiceDate.toISOString(),
                dueDate: invoice.dueDate.toISOString(),
                totalAmount: invoice.totalAmount.toString(),
                currency: 'KES',
                orderNumber: order.orderNumber,
                clientName: contact.name
            });

            if (!emailResult.success) {
                throw new BadRequestException(
                    `Failed to send email: ${emailResult.error}`
                );
            }

            this.logger.log(
                `Invoice email sent successfully for order ${data.orderId}`
            );

            // Create activity
            await this.orderTimelineModel.create({
                orderId: order.id,
                type: 'EMAIL_INVOICE',
                title: 'Invoice emailed',
                description: 'Invoice has been emailed to contact.',
                activityDate: new Date().toISOString()
            });

            return {
                success: true,
                message: 'Invoice email sent successfully'
            };
        } catch (error) {
            this.logger.error(
                `Error sending invoice email for order ${data.orderId}:`,
                error
            );

            if (
                error instanceof NotFoundException ||
                error instanceof BadRequestException
            ) {
                throw error;
            }

            throw new BadRequestException(
                `Failed to send invoice email: ${error.message}`
            );
        }
    }

    async sendOrderConfirmationEmail(data: {
        to: string;
        contactName: string;
        invoiceNumber: string;
        orderNumber: string;
        totalAmount: string;
        currency: string;
        clientPortalUrl: string;
    }): Promise<{ success: boolean; message?: string; error?: string }> {
        try {
            this.logger.log(
                `Sending order confirmation email to ${data.to} for order ${data.orderNumber}`
            );

            // Send the order confirmation email with portal access
            const emailResult =
                await this.emailService.sendOrderConfirmationWithPortalAccess({
                    to: data.to,
                    contactName: data.contactName,
                    invoiceNumber: data.invoiceNumber,
                    orderNumber: data.orderNumber,
                    totalAmount: data.totalAmount,
                    currency: data.currency,
                    clientPortalUrl: data.clientPortalUrl
                });

            if (!emailResult.success) {
                throw new BadRequestException(
                    `Failed to send email: ${emailResult.error}`
                );
            }

            this.logger.log(
                `Order confirmation email sent successfully for order ${data.orderNumber}`
            );

            return {
                success: true,
                message: 'Order confirmation email sent successfully'
            };
        } catch (error) {
            this.logger.error(
                `Error sending order confirmation email for order ${data.orderNumber}:`,
                error
            );

            if (
                error instanceof NotFoundException ||
                error instanceof BadRequestException
            ) {
                throw error;
            }

            throw new BadRequestException(
                `Failed to send order confirmation email: ${error.message}`
            );
        }
    }

    async processCheckout(
        projectId: string,
        userId: string,
        checkoutData: {
            cartItems: any[];
            customer: any;
            shippingDetails?: any;
            paymentProvider: 'mpesa' | 'paypal' | 'paystack' | 'stripe' | 'pay_later';
            deliveryMethod?: string;
            generateInvoice?: boolean;
        }
    ): Promise<{
        success: boolean;
        order: Order;
        invoice?: Invoice;
        paymentInitiation: any;
    }> {
        try {
            this.logger.log('Starting checkout process', {
                projectId,
                userId,
                itemCount: checkoutData.cartItems?.length,
                provider: checkoutData.paymentProvider
            });

            // Step 1: Validate payment provider is configured (skip for pay_later)
            // if (checkoutData.paymentProvider !== 'pay_later') {
            //     const providerConfigPattern = {
            //         mpesa: 'mpesa.getConfig',
            //         paypal: 'paypal.getConfig',
            //         paystack: 'paystack.getConfig',
            //         stripe: 'stripe.getConfig'
            //     };

            //     const configPattern =
            //         providerConfigPattern[checkoutData.paymentProvider];
            //     if (!configPattern) {
            //         throw new BadRequestException(
            //             `Invalid payment provider: ${checkoutData.paymentProvider}`
            //         );
            //     }

            //     const providerConfigResult = await firstValueFrom(
            //         this.paymentsClient
            //             .send(configPattern, { userId, projectId })
            //             .pipe(
            //                 timeout(5000),
            //                 catchError((error) => {
            //                     this.logger.error(
            //                         `Failed to get ${checkoutData.paymentProvider} config:`,
            //                         error
            //                     );
            //                     return of({ success: false, error: error.message });
            //                 })
            //             )
            //     );

            //     if (!providerConfigResult.success) {
            //         throw new BadRequestException(
            //             `Payment provider ${checkoutData.paymentProvider} is not configured. Please configure it in integrations.`
            //         );
            //     }
            // }

            // Step 2: Ensure client and contact exist or create them
            let clientId: any = null;
            let contactId: any = null;

            // check if contact exists
            let contactExist = await this.contactService.findByEmailOrPhone(projectId, checkoutData.customer.email, checkoutData.customer.phone);
            console.log('existing contact', JSON.stringify(contactExist, null, 2));

            if (contactExist) {
                if (contactExist.clientId == null || !contactExist.clientId) {
                    const newClient = await this.clientModel.create({
                        userId,
                        projectId,
                        clientType: 'Individual',
                        source: 'website',
                        name: checkoutData.customer.name,
                        email: checkoutData.customer.email,
                        phone: checkoutData.customer.phone,
                        physicalAddress: checkoutData.customer.physicalAddress,
                        preferredContactChannel:
                            checkoutData.customer.preferredContactChannel
                    });

                    await contactExist.update({ clientId: newClient.id })
                    clientId = newClient.id;

                } else {
                    clientId = contactExist.clientId;

                }
                contactId = contactExist.id;
            } else {
                const newClient = await this.clientModel.create({
                    userId,
                    projectId,
                    clientType: 'Individual',
                    source: 'website',
                    name: checkoutData.customer.name,
                    email: checkoutData.customer.email,
                    phone: checkoutData.customer.phone,
                    physicalAddress: checkoutData.customer.physicalAddress,
                    preferredContactChannel:
                        checkoutData.customer.preferredContactChannel
                });
                clientId = newClient.id;

                // Create contact for the client
                const newContact = await this.contactModel.create({
                    clientId,
                    userId,
                    projectId,
                    source: 'website',
                    name: checkoutData.customer.name,
                    email: checkoutData.customer.email,
                    phone: checkoutData.customer.phone,
                    physicalAddress: checkoutData.customer.physicalAddress,
                    preferredContactChannel:
                        checkoutData.customer.preferredContactChannel
                });
                contactId = newContact.id;
            }

            console.log('clientId', clientId);
            console.log('contactId', contactId);

            if (clientId == null || contactId == null) {
                throw new BadRequestException(
                    'Client information is required for checkout'
                );
            }

            // Step 3: Prepare order data
            const orderData: any = {
                clientId,
                contactId,
                source: 'website',
                items: checkoutData.cartItems,
                deliveryMethod: checkoutData.deliveryMethod || 'standard',
                generateInvoice: checkoutData.generateInvoice !== false
            };

            // Add shipping details if provided
            if (checkoutData.shippingDetails) {
                orderData.shippingAddress =
                    checkoutData.shippingDetails.address;
                orderData.shippingCity = checkoutData.shippingDetails.city;
                orderData.shippingState = checkoutData.shippingDetails.state;
                orderData.shippingCountry =
                    checkoutData.shippingDetails.country;
                orderData.shippingPostalCode =
                    checkoutData.shippingDetails.postalCode;
            }

            // Step 4: Create order and invoice using createOrderFromCheckout
            // This method will resolve inventory stock IDs from variant IDs
            const { order, invoice } = await this.createOrderFromCheckout(
                projectId,
                orderData,
                userId
            );

            this.logger.log('Order created successfully', {
                orderId: order.id,
                orderNumber: order.orderNumber,
                invoiceId: invoice?.id
            });

            // Step 5: Initiate payment based on provider
            let paymentInitiation: any = null;

            if (checkoutData.paymentProvider === 'pay_later') {
                this.logger.log('Processing Pay Later order', {
                    orderId: order.id
                });
                return {
                    success: true,
                    order,
                    invoice,
                    paymentInitiation: null
                };
            }

            const paymentAmount = Math.floor(Number(order.totalAmount));
            console.log('paymentAmount===', paymentAmount);

            const invoiceId = invoice?.id;

            console.log('---mpesa payload from checkout---');

            console.log({
                userId,
                projectId,
                initiateSTKPushDto: {
                    amount: paymentAmount,
                    phoneNumber: checkoutData.customer.phone,
                    accountReference: order.orderNumber,
                    transactionDesc: `Payment for order ${order.orderNumber}`,
                    invoiceId,
                    orderId: order.id
                }
            });

            switch (checkoutData.paymentProvider) {
                case 'mpesa':
                    const mpesaResult = await firstValueFrom(
                        this.paymentsClient
                            .send('mpesa.initiateSTKPush', {
                                userId,
                                projectId,
                                initiateSTKPushDto: {
                                    amount: Math.round(paymentAmount),
                                    phoneNumber: checkoutData.customer.phone,
                                    accountReference: order.orderNumber,
                                    transactionDesc: `Payment for order ${order.orderNumber}`,
                                    invoiceId,
                                    orderId: order.id
                                }
                            })
                            .pipe(
                                timeout(1000000),
                                catchError((error) => {
                                    this.logger.error(
                                        'Failed to initiate M-Pesa payment:',
                                        error
                                    );
                                    return of({
                                        success: false,
                                        error: error.message
                                    });
                                })
                            )
                    );
                    console.log('mpesaResult===');
                    console.log(mpesaResult);

                    if (mpesaResult.status != 'success') {
                        throw new BadRequestException(
                            `Failed to initiate M-Pesa payment: ${mpesaResult.error}`
                        );
                    }

                    paymentInitiation = {
                        provider: 'mpesa',
                        paymentId: mpesaResult.data.paymentId,
                        checkoutRequestId: mpesaResult.data.checkoutRequestId,
                        merchantRequestId: mpesaResult.data.merchantRequestId
                    };
                    break;

                case 'paypal':
                    const paypalResult = await firstValueFrom(
                        this.paymentsClient
                            .send('paypal.initiatePayment', {
                                userId,
                                projectId,
                                initiatePaymentDto: {
                                    amount: paymentAmount,
                                    currency: 'USD',
                                    description: `Payment for order ${order.orderNumber}`,
                                    invoiceId,
                                    orderId: order.id,
                                    successUrl: `${process.env.FRONTEND_URL}/payment/success`,
                                    cancelUrl: `${process.env.FRONTEND_URL}/payment/cancel`
                                }
                            })
                            .pipe(
                                timeout(100000000),
                                catchError((error) => {
                                    this.logger.error(
                                        'Failed to initiate PayPal payment:',
                                        error
                                    );
                                    return of({
                                        success: false,
                                        error: error.message
                                    });
                                })
                            )
                    );

                    if (!paypalResult.success) {
                        throw new BadRequestException(
                            `Failed to initiate PayPal payment: ${paypalResult.error}`
                        );
                    }

                    paymentInitiation = {
                        provider: 'paypal',
                        paymentId: paypalResult.data?.payment?.id,
                        approvalUrl: paypalResult.data?.approvalUrl,
                        orderId: paypalResult.data?.orderId
                    };
                    break;

                case 'paystack':
                    const paystackResult = await firstValueFrom(
                        this.paymentsClient
                            .send('paystack.initiatePayment', {
                                userId,
                                projectId,
                                initiatePaymentDto: {
                                    amount: paymentAmount * 100, // Paystack uses kobo
                                    email: checkoutData.customer.email,
                                    reference: `${order.orderNumber}-${Date.now()}`,
                                    metadata: {
                                        orderId: order.id,
                                        invoiceId,
                                        orderNumber: order.orderNumber
                                    },
                                    callbackUrl: `${process.env.FRONTEND_URL}/payment/success?status=success`
                                }
                            })
                            .pipe(
                                timeout(10000),
                                catchError((error) => {
                                    this.logger.error(
                                        'Failed to initiate Paystack payment:',
                                        error
                                    );
                                    return of({
                                        success: false,
                                        error: error.message
                                    });
                                })
                            )
                    );

                    if (!paystackResult.status) {
                        throw new BadRequestException(
                            `Failed to initiate Paystack payment: ${paystackResult.error}`
                        );
                    }

                    paymentInitiation = {
                        provider: 'paystack',
                        paymentId: paystackResult.data?.payment?.id,
                        authorizationUrl: paystackResult.data?.authorizationUrl,
                        reference: paystackResult.data?.reference,
                        accessCode: paystackResult.data?.accessCode,
                        key: paystackResult.data?.key
                    };
                    break;

                case 'stripe':
                    const stripeResult = await firstValueFrom(
                        this.paymentsClient
                            .send('stripe.initiatePayment', {
                                userId,
                                projectId,
                                initiatePaymentDto: {
                                    amount: paymentAmount * 100, // Stripe uses cents
                                    currency: 'usd',
                                    description: `Payment for order ${order.orderNumber}`,
                                    metadata: {
                                        orderId: order.id,
                                        invoiceId,
                                        orderNumber: order.orderNumber
                                    },
                                    successUrl: `${process.env.FRONTEND_URL}/checkout/success?session_id={CHECKOUT_SESSION_ID}&invoiceId=${invoiceId}`,
                                    cancelUrl: `${process.env.FRONTEND_URL}/checkout/cancel`
                                }
                            })
                            .pipe(
                                timeout(80000),
                                catchError((error) => {
                                    this.logger.error(
                                        'Failed to initiate Stripe payment:',
                                        error
                                    );
                                    return of({
                                        success: false,
                                        error: error.message
                                    });
                                })
                            )
                    );

                    console.log('stripeResult', stripeResult);


                    if (stripeResult.status !== 'success' && stripeResult.success !== true) {
                        throw new BadRequestException(
                            `Failed to initiate Stripe payment: ${stripeResult.error || stripeResult.message}`
                        );
                    }

                    paymentInitiation = {
                        provider: 'stripe',
                        paymentId: stripeResult.data?.paymentId,
                        clientSecret: stripeResult.data?.clientSecret,
                        key: stripeResult.data?.key,
                        paymentIntentId: stripeResult.data?.paymentIntentId
                    };
                    break;

                default:
                    throw new BadRequestException(
                        `Unsupported payment provider: ${checkoutData.paymentProvider}`
                    );
            }

            this.logger.log('Payment initiated successfully', {
                provider: checkoutData.paymentProvider,
                orderId: order.id,
                paymentId: paymentInitiation.paymentId
            });

            return {
                success: true,
                order,
                invoice,
                paymentInitiation
            };
        } catch (error) {
            this.logger.error('Error processing checkout:', {
                projectId,
                provider: checkoutData.paymentProvider,
                error: error.message,
                stack: error.stack
            });

            if (
                error instanceof NotFoundException ||
                error instanceof BadRequestException
            ) {
                throw error;
            }

            throw new BadRequestException(`Checkout failed: ${error.message}`);
        }
    }

    /**
     * Get orders by contact email (for client portal)
     */
    async getOrdersByContactEmail(email: string): Promise<any> {
        try {
            this.logger.log(`Getting orders for contact email: ${email}`);

            // Find all clients that have a contact with this email
            const client = await this.clientModel.findOne({
                where: {
                    email: email
                }
            });

            if (!client) {
                this.logger.log(`No contacts found with email: ${email}`);
                return {
                    orders: [],
                    pagination: {
                        total: 0,
                        page: 1,
                        limit: 10,
                        pages: 0
                    }
                };
            }

            const clientIds = [];

            this.logger.log(
                `Found ${clientIds.length} clients for email ${email}: ${clientIds.join(', ')}`
            );

            // Get all orders for these clients
            const { count, rows: orders } =
                await this.orderModel.findAndCountAll({
                    where: {
                        clientId: client.id
                    },
                    include: [
                        {
                            model: Client
                        },
                        {
                            model: OrderItem
                        }
                    ],
                    order: [['createdAt', 'DESC']]
                });

            // Enrich orders with data from microservices
            const enrichedOrders = await Promise.all(
                orders.map(async (order) => {
                    const orderJson = order.toJSON();

                    // Enrich order items with variant and product data
                    if (
                        orderJson.orderItems &&
                        orderJson.orderItems.length > 0
                    ) {
                        const enrichedItems = await Promise.all(
                            orderJson.orderItems.map(async (item: any) => {
                                const [variant, inventoryStock] =
                                    await Promise.all([
                                        this.getProductVariant(item.variantId),
                                        this.getInventoryStock(
                                            item.inventoryStockId
                                        )
                                    ]);

                                return {
                                    ...item,
                                    variant: variant || null,
                                    inventoryStock: inventoryStock || null
                                };
                            })
                        );
                        orderJson.orderItems = enrichedItems;
                    }

                    return orderJson;
                })
            );

            this.logger.log(
                `Found ${enrichedOrders.length} orders for email ${email}`
            );

            return {
                orders: enrichedOrders,
                pagination: {
                    total: count,
                    page: 1,
                    limit: count,
                    pages: 1
                }
            };
        } catch (error) {
            this.logger.error(
                `Error getting orders for contact email ${email}:`,
                error
            );
            throw error;
        }
    }

    async getOrdersByClientId(projectId: string, clientId: string) {
        try {
            const client = await this.contactModel.findByPk(clientId);

            if (!client) {
                throw new NotFoundException(
                    'No orders found for this email address'
                );
            }

            // Get all orders for these clients
            const { count, rows: orders } =
                await this.orderModel.findAndCountAll({
                    where: {
                        clientId: client.id,
                        projectId
                    },
                    include: [
                        {
                            model: Client
                        },
                        {
                            model: OrderItem
                        }
                    ],
                    order: [['createdAt', 'DESC']]
                });

            // Enrich orders with data from microservices
            const enrichedOrders = await Promise.all(
                orders.map(async (order) => {
                    const orderJson = order.toJSON();

                    // Enrich order items with variant and product data
                    if (
                        orderJson.orderItems &&
                        orderJson.orderItems.length > 0
                    ) {
                        const enrichedItems = await Promise.all(
                            orderJson.orderItems.map(async (item: any) => {
                                const [variant] = await Promise.all([
                                    this.getProductVariant(item.variantId)
                                ]);

                                return {
                                    ...item,
                                    variant: variant || null
                                };
                            })
                        );
                        orderJson.orderItems = enrichedItems;
                    }

                    return orderJson;
                })
            );

            return {
                orders: enrichedOrders,
                pagination: {
                    total: count,
                    page: 1,
                    limit: count,
                    pages: 1
                }
            };
        } catch (error) {
            throw error;
        }
    }

    /**
     * Get specific order by ID for a contact (for client portal)
     */
    async getOrderByIdForClient(orderId: string, email: string): Promise<any> {
        try {
            this.logger.log(
                `Getting order ${orderId} for contact email: ${email}`
            );

            // Find all clients that have a contact with this email
            const client = await this.contactModel.findOne({
                where: {
                    email: email
                }
            });

            if (!client) {
                throw new NotFoundException(
                    'No orders found for this email address'
                );
            }

            const clientIds = [];

            // Get the order if it belongs to one of the clients
            const order = await this.orderModel.findOne({
                where: {
                    id: orderId,
                    clientId: client.id
                },
                include: [
                    {
                        model: Client
                    },
                    {
                        model: OrderItem
                    },
                    {
                        model: Invoice,
                        required: false
                    }
                ]
            });

            if (!order) {
                throw new NotFoundException('Order not found or access denied');
            }

            const orderJson = order.toJSON();

            // Enrich order items with variant and product data
            if (orderJson.orderItems && orderJson.orderItems.length > 0) {
                const enrichedItems = await Promise.all(
                    orderJson.orderItems.map(async (item: any) => {
                        const [variant, inventoryStock] = await Promise.all([
                            this.getProductVariant(item.variantId),
                            this.getInventoryStock(item.inventoryStockId)
                        ]);

                        return {
                            ...item,
                            variant: variant || null,
                            inventoryStock: inventoryStock || null
                        };
                    })
                );
                orderJson.orderItems = enrichedItems;
            }

            this.logger.log(
                `Successfully retrieved order ${orderId} for email ${email}`
            );

            return orderJson;
        } catch (error) {
            this.logger.error(
                `Error getting order ${orderId} for contact email ${email}:`,
                error
            );
            throw error;
        }
    }
}
