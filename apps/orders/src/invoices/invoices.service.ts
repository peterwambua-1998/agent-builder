import {
    Injectable,
    BadRequestException,
    NotFoundException,
    Inject
} from '@nestjs/common';
import { Op } from 'sequelize';
import { Invoice } from './models/invoice.model';
import { Client } from '../clients/clients.model';
import { Contact } from '../contacts/contacts.model';
import { Order } from '../order/models/order.model';
import { InjectModel } from '@nestjs/sequelize';
import { OrderItem } from '../order/models/order-item.model';
import { OrdersService } from '../order/orders.service';
import { OrderTimeline } from '../order/models/order-timeline.model';

@Injectable()
export class InvoicesService {
    constructor(
        @InjectModel(Invoice)
        private invoiceModel: typeof Invoice,
        @InjectModel(Order)
        private orderModel: typeof Order,
        @InjectModel(OrderItem)
        private orderItemModel: typeof OrderItem,
        @InjectModel(OrderTimeline)
        private orderTimelineModel: typeof OrderTimeline,
        private orderService: OrdersService
    ) {}

    async findAll(projectId: string, queryParams: any, userId: string) {
        try {
            const {
                page = 1,
                limit = 10,
                paymentStatus,
                clientId,
                startDate,
                endDate,
                search
            } = queryParams;
            const offset = (page - 1) * limit;
            const where: any = { projectId };

            console.log(
                `Retrieving invoices for project ${projectId} and user ${userId} with filters:`,
                {
                    paymentStatus,
                    clientId,
                    startDate,
                    endDate,
                    search,
                    page,
                    limit
                }
            );

            if (paymentStatus) where.paymentStatus = paymentStatus;
            if (clientId) where.clientId = clientId;

            if (startDate && endDate) {
                where.invoiceDate = {
                    [Op.between]: [new Date(startDate), new Date(endDate)]
                };
            } else if (startDate) {
                where.invoiceDate = {
                    [Op.gte]: new Date(startDate)
                };
            } else if (endDate) {
                where.invoiceDate = {
                    [Op.lte]: new Date(endDate)
                };
            }

            if (search) {
                where[Op.or] = [
                    { invoiceNumber: { [Op.iLike]: `%${search}%` } }
                ];
            }

            const { count, rows: invoices } =
                await this.invoiceModel.findAndCountAll({
                    where,
                    include: [
                        {
                            model: Client,
                            where: { userId }, // Filter by user's clients
                            include: [
                                {
                                    model: Contact,
                                    limit: 1,
                                    order: [['createdAt', 'DESC']]
                                }
                            ]
                        },
                        {
                            model: Order,
                            attributes: ['id', 'orderNumber', 'status']
                        }
                    ],
                    order: [['createdAt', 'DESC']],
                    limit: Number.parseInt(limit.toString()),
                    offset: Number.parseInt(offset.toString())
                });

            console.log(
                `Retrieved ${invoices.length} invoices out of ${count} total for user ${userId}`
            );

            return {
                invoices,
                pagination: {
                    total: count,
                    page: Number.parseInt(page.toString()),
                    limit: Number.parseInt(limit.toString()),
                    pages: Math.ceil(count / limit)
                }
            };
        } catch (error) {
            console.error('Error retrieving invoices:', {
                projectId,
                userId,
                queryParams,
                error: error.message,
                timestamp: new Date().toISOString()
            });
            throw new BadRequestException(
                `Failed to retrieve invoices: ${error.message}`
            );
        }
    }

    async findOne(invoiceId: string): Promise<Invoice> {
        try {
            let invoice = await this.invoiceModel.findByPk(invoiceId);
            console.log('invoice==', invoice);

            if (invoice == null) {
                throw new NotFoundException('Invoice not found');
            }
            return invoice;
        } catch (error) {
            console.log('invoice find one error: ', error);
            throw error;
        }
    }

    async updateStatus(data: { invoiceId: string; status: string }) {
        try {
            let invoice = await this.invoiceModel.findByPk(data.invoiceId);

            if (!invoice) {
                throw new NotFoundException('invoice not found');
            }

            // Update invoice payment status
            await invoice.update({
                paymentStatus: data.status
            });

            // Also update the corresponding order's payment status
            if (invoice.orderId) {
                const order = await this.orderModel.findByPk(invoice.orderId, {
                    include: [{ model: OrderItem }]
                });

                if (order) {
                    if (!order.isReservedQtyReleased) {
                        // release available stock if status is paid
                        if (
                            data.status === 'Paid' ||
                            data.status === 'Partial'
                        ) {
                            for (const item of order.orderItems) {
                                await this.orderService.releaseInventoryStock(
                                    item.inventoryStockId,
                                    Number(item.quantity),
                                    `Order ${order.orderNumber} fully paid`
                                );
                            }
                        }
                    }

                    await order.update({
                        paymentStatus: data.status,
                        isReservedQtyReleased: true
                    });

                    // Create activity
                    await this.orderTimelineModel.create({
                        orderId: order.id,
                        type: 'ORDER_PAYMENT',
                        title: 'Order payment created',
                        description:
                            'payment of order was created. Status ' +
                            data.status +
                            '.',
                        activityDate: new Date().toISOString()
                    });

                    console.log(
                        `Updated order ${order.id} payment status to ${data.status}`
                    );
                } else {
                    console.warn(
                        `Order ${invoice.orderId} not found for invoice ${data.invoiceId}`
                    );
                }
            }

            return { success: true };
        } catch (error) {
            console.log('invoice status update error: ', error);
            throw error;
        }
    }
}
