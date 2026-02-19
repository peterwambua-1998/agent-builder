import { Controller, Inject } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { OrdersService } from './orders.service';
import { ClientsService } from '../clients/clients.service';
import { ContactsService } from '../contacts/contacts.service';
import { PdfService } from '../services/pdf.service';
import type { QueryOrdersDto } from './dto/query-orders.dto';

@Controller()
export class OrdersController {
    constructor(
        private readonly ordersService: OrdersService,
        private readonly clientsService: ClientsService,
        private readonly contactsService: ContactsService,
        private readonly pdfService: PdfService
    ) {}

    @MessagePattern('crm.orders.findAll')
    async findAll(
        @Payload() data: { projectId: string; queryDto: QueryOrdersDto }
    ) {
        try {
            console.log(
                'Attempting to find orders with data:',
                JSON.stringify(data, null, 2)
            );

            const result = await this.ordersService.findAll(
                data.projectId,
                data.queryDto
            );

            console.log('Orders retrieved successfully:', {
                count: result.orders.length,
                pagination: result.pagination
            });

            return {
                success: true,
                message: `Retrieved ${result.orders.length} orders successfully`,
                data: result,
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            // Enhanced error logging
            console.error('Error in orders.findAll:', {
                message: error.message,
                stack: error.stack,
                name: error.name,
                projectId: data.projectId,
                queryDto: data.queryDto,
                timestamp: new Date().toISOString()
            });

            return {
                success: false,
                message: 'Failed to retrieve orders',
                error: error.message,
                // Include more error details for debugging
                errorDetails: {
                    name: error.name,
                    stack:
                        process.env.NODE_ENV === 'development'
                            ? error.stack
                            : undefined
                },
                timestamp: new Date().toISOString()
            };
        }
    }

    @MessagePattern('crm.orders.create')
    async create(
        @Payload()
        data: {
            projectId: string;
            createOrderDto: any;
            userId: string;
        }
    ) {
        console.log('orders create', data.createOrderDto);

        try {
            const result = await this.ordersService.createOrder(
                data.projectId,
                data.createOrderDto,
                data.userId
            );

            // Since you're using .get({ plain: true }) in the service, the properties are directly accessible
            const orderNumber = result?.order?.orderNumber || 'N/A';
            const invoiceNumber = result?.invoice?.invoiceNumber || null;

            return {
                success: true,
                message: 'Order created successfully',
                data: result,
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to create order',
                error: error.message,
                timestamp: new Date().toISOString()
            };
        }
    }

    @MessagePattern('crm.orders.findOne')
    async findOne(@Payload() data: { id: string }) {
        try {
            const order = await this.ordersService.findOne(data.id);
            return {
                success: true,
                message: `Order ${order.orderNumber} retrieved successfully`,
                data: { order },
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            return {
                success: false,
                message: `Failed to retrieve order with ID: ${data.id}`,
                error: error.message,
                timestamp: new Date().toISOString()
            };
        }
    }

    @MessagePattern('crm.orders.processCheckout')
    async processCheckout(
        @Payload()
        data: {
            projectId: string;
            userId: string;
            checkoutData: {
                cartItems: any[];
                customer: any;
                shippingDetails?: any;
                paymentProvider: 'mpesa' | 'paypal' | 'paystack' | 'stripe';
                deliveryMethod?: string;
                generateInvoice?: boolean;
            };
        }
    ) {
        try {
            console.log('Processing checkout:', {
                projectId: data.projectId,
                itemCount: data.checkoutData.cartItems?.length,
                provider: data.checkoutData.paymentProvider
            });

            const result = await this.ordersService.processCheckout(
                data.projectId,
                data.userId,
                data.checkoutData
            );

            return {
                success: true,
                message: 'Checkout processed successfully',
                data: result,
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            console.error('Error processing checkout:', {
                message: error.message,
                stack: error.stack,
                projectId: data.projectId
            });

            

            return {
                success: false,
                message: 'Failed to process checkout',
                error: error.message,
                timestamp: new Date().toISOString()
            };
        }
    }

    @MessagePattern('crm.orders.cancel')
    async cancel(@Payload() data: { id: string; userId: string }) {
        try {
            const order = await this.ordersService.cancelOrder(
                data.id,
                data.userId
            );
            return {
                success: true,
                message: `Order ${order.orderNumber} has been canceled successfully. Inventory has been restored.`,
                data: { order },
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            return {
                success: false,
                message: `Failed to cancel order with ID: ${data.id}`,
                error: error.message,
                timestamp: new Date().toISOString()
            };
        }
    }

    @MessagePattern('crm.orders.create_client')
    async createClient(
        @Payload() data: { userId: string; projectId: string; clientData: any }
    ) {
        try {
            const client = await this.clientsService.create(
                { ...data.clientData, projectId: data.projectId },
                data.userId
            );
            return {
                success: true,
                message: 'Client created successfully',
                data: client,
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to create client',
                error: error.message,
                timestamp: new Date().toISOString()
            };
        }
    }

    @MessagePattern('crm.orders.create_contact')
    async createContact(@Payload() data: { userId: string; contactData: any }) {
        try {
            const contact = await this.contactsService.create(
                data.contactData,
                data.userId
            );
            return {
                success: true,
                message: 'Contact created successfully',
                data: contact,
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to create contact',
                error: error.message,
                timestamp: new Date().toISOString()
            };
        }
    }

    @MessagePattern('crm.orders.findContactByEmailOrPhone')
    async findContactByEmailOrPhone(
        @Payload() data: { projectId: string; email?: string; phone?: string }
    ) {
        try {
            const contact = await this.contactsService.findByEmailOrPhone(
                data.projectId,
                data.email,
                data.phone
            );
            return {
                success: true,
                message: contact ? 'Contact found' : 'Contact not found',
                data: contact,
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to find contact',
                error: error.message,
                timestamp: new Date().toISOString()
            };
        }
    }

    // @MessagePattern('crm.orders.updatePayamntStatus')
    // async updatePayamntStatus(
    //     @Payload() data: { orderId: string; status: string }
    // ) {
    //     try {
    //         console.log('order data', data);
    //         const result = await this.ordersService.updatePayamntStatus(data);
    //         return {
    //             success: true,
    //             message: 'Order payment status updated successfully',
    //             data: result,
    //             timestamp: new Date().toISOString()
    //         };
    //     } catch (error) {
    //         console.error('Error updating order payment status:', error);
    //         return {
    //             success: false,
    //             message: 'Failed to update order payment status',
    //             error: error.message,
    //             timestamp: new Date().toISOString()
    //         };
    //     }
    // }

    @MessagePattern('crm.orders.sendInvoiceEmail')
    async sendInvoiceEmail(
        @Payload() data: { orderId: string; contactEmail: string }
    ) {
        try {
            const result = await this.ordersService.sendInvoiceEmail(data);
            return {
                success: true,
                message: result.message,
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            console.error('Error sending invoice email:', error);
            return {
                success: false,
                message: 'Failed to send invoice email',
                error: error.message,
                timestamp: new Date().toISOString()
            };
        }
    }

    @MessagePattern('crm.orders.sendOrderConfirmationEmail')
    async sendOrderConfirmationEmail(
        @Payload()
        data: {
            to: string;
            contactName: string;
            invoiceNumber: string;
            orderNumber: string;
            totalAmount: string;
            currency: string;
            clientPortalUrl: string;
        }
    ) {
        try {
            const result =
                await this.ordersService.sendOrderConfirmationEmail(data);
            return {
                success: true,
                message: result.message,
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            console.error('Error sending order confirmation email:', error);
            return {
                success: false,
                message: 'Failed to send order confirmation email',
                error: error.message,
                timestamp: new Date().toISOString()
            };
        }
    }

    @MessagePattern('crm.orders.generateInvoicePdf')
    async generateInvoicePdf(
        @Payload() data: { orderId: string; userId: string }
    ) {
        try {
            const pdfBuffer = await this.pdfService.generateInvoicePdf(
                data.orderId,
                data.userId
            );
            return {
                success: true,
                data: pdfBuffer,
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            console.error('Error generating invoice PDF:', error);
            return {
                success: false,
                message: 'Failed to generate invoice PDF',
                error: error.message,
                timestamp: new Date().toISOString()
            };
        }
    }

    @MessagePattern('crm.orders.printOrder')
    async printOrder(@Payload() data: { orderId: string; userId: string }) {
        try {
            const pdfBuffer = await this.pdfService.generateOrderPdf(
                data.orderId,
                data.userId
            );
            return {
                success: true,
                data: pdfBuffer,
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            console.error('Error generating order PDF:', error);
            return {
                success: false,
                message: 'Failed to generate order PDF',
                error: error.message,
                timestamp: new Date().toISOString()
            };
        }
    }

    @MessagePattern('crm.orders.getByContactEmail')
    async getOrdersByContactEmail(@Payload() data: any) {
        try {
            const { email } = data;

            if (!email) {
                return {
                    success: false,
                    message: 'Email is required',
                    timestamp: new Date().toISOString()
                };
            }

            const result =
                await this.ordersService.getOrdersByContactEmail(email);

            return {
                success: true,
                data: result,
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            console.error('Error getting orders by contact email:', error);
            return {
                success: false,
                message: 'Failed to get orders',
                error: error.message,
                timestamp: new Date().toISOString()
            };
        }
    }

    @MessagePattern('crm.orders.getByIdForContact')
    async getOrderByIdForClient(@Payload() data: any) {
        try {
            const { orderId, email } = data;

            if (!orderId || !email) {
                return {
                    success: false,
                    message: 'orderId and email are required',
                    timestamp: new Date().toISOString()
                };
            }

            const result = await this.ordersService.getOrderByIdForClient(
                orderId,
                email
            );

            return {
                success: true,
                data: result,
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            console.error('Error getting order by ID for contact:', error);
            return {
                success: false,
                message: error.message || 'Failed to get order',
                error: error.message,
                timestamp: new Date().toISOString()
            };
        }
    }

    @MessagePattern('crm.orders.getOrdersByClientId')
    async getOrdersByClientId(
        @Payload() data: { clientId: string; projectId: string }
    ) {
        return await this.ordersService.getOrdersByClientId(
            data.projectId,
            data.clientId
        );
    }
}
