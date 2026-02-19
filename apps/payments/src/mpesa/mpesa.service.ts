import {
    Injectable,
    NotFoundException,
    BadRequestException,
    Logger,
    Inject
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { ConfigService } from '@nestjs/config';
import { Payment } from '../models/payment.model';
import { ClientPaymentMethod } from '../models/client-payment-method.model';
import { PaymentMethod } from '../models/payment-method.model';
import { SetupMpesaDto } from './dto/setup-mpesa.dto';
import { InitiateSTKPushDto } from './dto/initiate-stk-push.dto';
import { Mpesa } from './mpesa';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import sequelize from 'sequelize';
import { Op } from 'sequelize';

@Injectable()
export class MpesaService {
    private readonly logger = new Logger(MpesaService.name);

    constructor(
        @InjectModel(Payment)
        private paymentModel: typeof Payment,
        @InjectModel(ClientPaymentMethod)
        private clientPaymentMethodModel: typeof ClientPaymentMethod,
        @InjectModel(PaymentMethod)
        private paymentMethodModel: typeof PaymentMethod,
        @Inject('ORDERS_SERVICE')
        private readonly ordersClient: ClientProxy,
        private readonly configService: ConfigService
    ) {}

    async setupMpesa(
        userId: string,
        projectId: string,
        setupMpesaDto: SetupMpesaDto
    ) {
        try {
            const {
                shortcode,
                consumerKey,
                consumerSecret,
                passkey,
                businessType,
                responseType,
                environment,
                accountName,
                isDefault
            } = setupMpesaDto;

            // Find M-Pesa payment method from the system
            const mpesaPaymentMethod = await this.paymentMethodModel.findOne({
                where: { code: 'mpesa-1' }
            });

            if (!mpesaPaymentMethod) {
                throw new NotFoundException(
                    'M-Pesa payment method not found in the system'
                );
            }

            const additionalInfo = {
                shortcode,
                consumerKey,
                consumerSecret,
                passkey,
                businessType: businessType || 'paybill',
                responseType: responseType || 'Completed',
                environment: environment || 'sandbox'
            };

            // Create new M-Pesa account (no longer checking for existing)
            const clientPaymentMethod = await this.clientPaymentMethodModel.create({
                projectId,
                userId,
                paymentMethodId: mpesaPaymentMethod.id,
                isDefault: isDefault === true,
                accountName: accountName || 'M-Pesa Integration',
                accountNumber: shortcode,
                additionalInfo
            });

            // If this is set as default, update other M-Pesa accounts to not be default
            if (isDefault) {
                await this.clientPaymentMethodModel.update(
                    { isDefault: false },
                    {
                        where: {
                            userId,
                            projectId,
                            paymentMethodId: mpesaPaymentMethod.id,
                            id: { [Op.ne]: clientPaymentMethod.id }
                        }
                    }
                );
            }

            return {
                id: clientPaymentMethod.id,
                userId: clientPaymentMethod.userId,
                paymentMethodId: clientPaymentMethod.paymentMethodId,
                isDefault: clientPaymentMethod.isDefault,
                accountName: clientPaymentMethod.accountName,
                accountNumber: clientPaymentMethod.accountNumber,
                projectId,
                additionalInfo: {
                    shortcode,
                    businessType: clientPaymentMethod.additionalInfo.businessType,
                    environment: clientPaymentMethod.additionalInfo.environment,
                    responseType: clientPaymentMethod.additionalInfo.responseType,
                    hasPasskey: !!clientPaymentMethod.additionalInfo.passkey
                }
            };
        } catch (error) {
            console.log('error creating mpesa', error);
            throw error;
        }
    }

    async updateMpesaConfig(
        userId: string,
        projectId: string,
        accountId: string,
        setupMpesaDto: SetupMpesaDto
    ) {
        const {
            shortcode,
            consumerKey,
            consumerSecret,
            passkey,
            businessType,
            responseType,
            environment,
            accountName,
            isDefault
        } = setupMpesaDto;

        const mpesaPaymentMethod = await this.paymentMethodModel.findOne({
            where: { code: 'mpesa-1' }
        });

        if (!mpesaPaymentMethod) {
            throw new NotFoundException(
                'M-Pesa payment method not found in the system'
            );
        }

        const clientPaymentMethod = await this.clientPaymentMethodModel.findOne({
            where: {
                id: accountId,
                userId,
                projectId,
                paymentMethodId: mpesaPaymentMethod.id
            }
        });

        if (!clientPaymentMethod) {
            throw new NotFoundException('M-Pesa account not found');
        }

        const additionalInfo = {
            shortcode,
            consumerKey: consumerKey || clientPaymentMethod.additionalInfo?.consumerKey,
            consumerSecret: consumerSecret || clientPaymentMethod.additionalInfo?.consumerSecret,
            passkey: passkey || clientPaymentMethod.additionalInfo?.passkey,
            businessType: businessType || clientPaymentMethod.additionalInfo?.businessType || 'paybill',
            responseType: responseType || clientPaymentMethod.additionalInfo?.responseType || 'Completed',
            environment: environment || clientPaymentMethod.additionalInfo?.environment || 'sandbox'
        };

        await clientPaymentMethod.update({
            isDefault: isDefault === true,
            accountName: accountName || clientPaymentMethod.accountName,
            accountNumber: shortcode,
            additionalInfo
        });

        // If this is set as default, update other M-Pesa accounts to not be default
        if (isDefault) {
            await this.clientPaymentMethodModel.update(
                { isDefault: false },
                {
                    where: {
                        userId,
                        projectId,
                        paymentMethodId: mpesaPaymentMethod.id,
                        id: { [Op.ne]: clientPaymentMethod.id }
                    }
                }
            );
        }

        await clientPaymentMethod.reload();

        return {
            id: clientPaymentMethod.id,
            userId: clientPaymentMethod.userId,
            paymentMethodId: clientPaymentMethod.paymentMethodId,
            isDefault: clientPaymentMethod.isDefault,
            accountName: clientPaymentMethod.accountName,
            accountNumber: clientPaymentMethod.accountNumber,
            projectId,
            additionalInfo: {
                shortcode: clientPaymentMethod.additionalInfo.shortcode,
                businessType: clientPaymentMethod.additionalInfo.businessType,
                environment: clientPaymentMethod.additionalInfo.environment,
                responseType: clientPaymentMethod.additionalInfo.responseType,
                hasPasskey: !!clientPaymentMethod.additionalInfo.passkey
            }
        };
    }

    async getMpesaConfigs(userId: string, projectId: string) {
        try {
            const mpesaPaymentMethod = await this.paymentMethodModel.findOne({
                where: { code: 'mpesa-1' }
            });

            if (!mpesaPaymentMethod) {
                throw new NotFoundException(
                    'M-Pesa payment method not found in system'
                );
            }

            const clientPaymentMethods = await this.clientPaymentMethodModel.findAll({
                where: {
                    userId,
                    paymentMethodId: mpesaPaymentMethod.id,
                    projectId
                },
                order: [['createdAt', 'DESC']]
            });

            if (!clientPaymentMethods || clientPaymentMethods.length === 0) {
                throw new NotFoundException(
                    'M-Pesa configurations not found for this user'
                );
            }

            return clientPaymentMethods.map(config => ({
                id: config.id,
                userId: config.userId,
                paymentMethodId: config.paymentMethodId,
                isDefault: config.isDefault,
                accountName: config.accountName,
                accountNumber: config.accountNumber,
                createdAt: config.createdAt,
                lastActive: config.updatedAt,
                additionalInfo: {
                    shortcode: config.additionalInfo?.shortcode,
                    businessType: config.additionalInfo?.businessType || 'paybill',
                    environment: config.additionalInfo?.environment || 'sandbox',
                    responseType: config.additionalInfo?.responseType || 'Completed',
                    hasConsumerKey: !!config.additionalInfo?.consumerKey,
                    hasConsumerSecret: !!config.additionalInfo?.consumerSecret,
                    hasPasskey: !!config.additionalInfo?.passkey
                }
            }));
        } catch (error) {
            console.log(error);
            throw error;
        }
    }

    async getMpesaConfig(userId: string, projectId: string) {
        try {
            const mpesaPaymentMethod = await this.paymentMethodModel.findOne({
                where: { code: 'mpesa-1' }
            });

            if (!mpesaPaymentMethod) {
                throw new NotFoundException(
                    'M-Pesa payment method not found in system'
                );
            }

            // Get default account or first account
            const clientPaymentMethod = await this.clientPaymentMethodModel.findOne({
                where: {
                    userId,
                    paymentMethodId: mpesaPaymentMethod.id,
                    projectId
                },
                order: [
                    ['isDefault', 'DESC'],
                    ['createdAt', 'DESC']
                ]
            });

            if (!clientPaymentMethod) {
                throw new NotFoundException(
                    'M-Pesa configuration not found for this user'
                );
            }

            return {
                id: clientPaymentMethod.id,
                userId: clientPaymentMethod.userId,
                paymentMethodId: clientPaymentMethod.paymentMethodId,
                isDefault: clientPaymentMethod.isDefault,
                accountName: clientPaymentMethod.accountName,
                accountNumber: clientPaymentMethod.accountNumber,
                additionalInfo: {
                    shortcode: clientPaymentMethod.additionalInfo?.shortcode,
                    businessType: clientPaymentMethod.additionalInfo?.businessType || 'paybill',
                    environment: clientPaymentMethod.additionalInfo?.environment || 'sandbox',
                    responseType: clientPaymentMethod.additionalInfo?.responseType || 'Completed',
                    hasConsumerKey: !!clientPaymentMethod.additionalInfo?.consumerKey,
                    hasConsumerSecret: !!clientPaymentMethod.additionalInfo?.consumerSecret,
                    hasPasskey: !!clientPaymentMethod.additionalInfo?.passkey
                }
            };
        } catch (error) {
            console.log(error);
            throw error;
        }
    }

    async deleteMpesaConfig(
        userId: string,
        projectId: string,
        accountId: string
    ) {
        const mpesaPaymentMethod = await this.paymentMethodModel.findOne({
            where: { code: 'mpesa-1' }
        });

        if (!mpesaPaymentMethod) {
            throw new NotFoundException(
                'M-Pesa payment method not found in the system'
            );
        }

        const clientPaymentMethod = await this.clientPaymentMethodModel.findOne({
            where: {
                id: accountId,
                userId,
                projectId,
                paymentMethodId: mpesaPaymentMethod.id
            }
        });

        if (!clientPaymentMethod) {
            throw new NotFoundException('M-Pesa account not found');
        }

        await clientPaymentMethod.destroy();

        return {
            success: true,
            message: 'M-Pesa account deleted successfully'
        };
    }

    async initiateSTKPush(
        userId: string,
        projectId: string,
        initiateSTKPushDto: InitiateSTKPushDto
    ) {
        try {
            let { amount, phoneNumber, invoiceId, description, accountId } =
                initiateSTKPushDto;

            amount = Number(amount);

            // First, find the M-Pesa payment method
            const mpesaPaymentMethod = await this.paymentMethodModel.findOne({
                where: { code: 'mpesa-1' }
            });

            if (!mpesaPaymentMethod) {
                throw new NotFoundException(
                    'M-Pesa payment method not found in the system'
                );
            }

            let clientPaymentMethod;

            if (accountId) {
                // Use specific account if provided
                clientPaymentMethod = await this.clientPaymentMethodModel.findOne({
                    where: {
                        id: accountId,
                        userId,
                        projectId,
                        paymentMethodId: mpesaPaymentMethod.id
                    },
                    include: [{ model: PaymentMethod, as: 'paymentMethod' }]
                });
            } else {
                // Use default account or first account
                clientPaymentMethod = await this.clientPaymentMethodModel.findOne({
                    where: {
                        userId,
                        projectId,
                        paymentMethodId: mpesaPaymentMethod.id
                    },
                    order: [
                        ['isDefault', 'DESC'],
                        ['createdAt', 'DESC']
                    ],
                    include: [{ model: PaymentMethod, as: 'paymentMethod' }]
                });
            }

            if (!clientPaymentMethod) {
                throw new NotFoundException(
                    'M-Pesa configuration not found for this project. Please setup M-Pesa first.'
                );
            }

            const mpesaConfig = clientPaymentMethod.additionalInfo || {};
            if (
                !mpesaConfig.shortcode ||
                !mpesaConfig.consumerKey ||
                !mpesaConfig.consumerSecret ||
                !mpesaConfig.passkey
            ) {
                throw new BadRequestException(
                    'Incomplete M-Pesa configuration. Please provide shortcode, consumer key, consumer secret, and passkey.'
                );
            }

            const mpesaService = new Mpesa({
                shortcode: mpesaConfig.shortcode,
                consumerKey: mpesaConfig.consumerKey,
                consumerSecret: mpesaConfig.consumerSecret,
                passkey: mpesaConfig.passkey,
                responseType: mpesaConfig.responseType || 'Completed',
                environment: mpesaConfig.environment || 'sandbox',
                businessType: mpesaConfig.businessType || 'paybill'
            });

            const paymentReference = `INV-${invoiceId}-${Date.now().toString().slice(-6)}`;

            const stkRequest = await this.paymentModel.create({
                invoiceId: invoiceId,
                clientId: userId,
                paymentMethodId: clientPaymentMethod.paymentMethodId,
                amount: Number(amount),
                status: 'pending',
                phoneNumber,
                referenceNumber: paymentReference,
                metadata: {
                    requestType: 'stkpush',
                    initiatedAt: new Date().toISOString(),
                    accountId: clientPaymentMethod.id
                }
            });

            const stkPushResponse = await mpesaService.initiateSTKPush({
                amount,
                phoneNumber,
                invoiceNumber: paymentReference,
                accountReference: paymentReference,
                transactionDesc:
                    description || `Payment for Invoice ${invoiceId}`,
                callbackUrl: `${process.env.SERVER_URL}/payments/mpesa/stk-callback/${userId}/${stkRequest.id}`
            });

            await stkRequest.update({
                transactionId: stkPushResponse.CheckoutRequestID,
                metadata: {
                    ...stkRequest.metadata,
                    merchantRequestId: stkPushResponse.MerchantRequestID,
                    checkoutRequestId: stkPushResponse.CheckoutRequestID,
                    stkPushResponse
                }
            });

            return {
                paymentId: stkRequest.id,
                checkoutRequestId: stkPushResponse.CheckoutRequestID,
                merchantRequestId: stkPushResponse.MerchantRequestID,
                message: stkPushResponse.CustomerMessage
            };
        } catch (error) {
            this.logger.error('Error initiating STK Push:', {
                error: error.message,
                stack: error.stack,
                userId,
                projectId,
                invoiceId: initiateSTKPushDto.invoiceId,
                amount: initiateSTKPushDto.amount
            });
            throw error;
        }
    }

    async handleStkCallback(
        userId: string,
        paymentId: string,
        callbackData: any
    ) {
        try {
            this.logger.log('STK Callback received:', {
                userId,
                paymentId,
                callbackData
            });

            const payment = await this.paymentModel.findOne({
                where: { id: paymentId, clientId: userId }
            });

            if (!payment) {
                this.logger.error(
                    `Payment with ID ${paymentId} not found for user ${userId}`
                );
                return;
            }

            const stkCallback = callbackData.Body.stkCallback;
            const resultCode = stkCallback.ResultCode;
            const resultDesc = stkCallback.ResultDesc;

            const paymentUpdateData = {
                metadata: {
                    ...payment.metadata,
                    callbackReceived: true,
                    callbackTime: new Date().toISOString(),
                    resultCode,
                    resultDesc,
                    fullCallback: callbackData
                }
            };

            if (resultCode === 0) {
                const callbackMetadata = stkCallback.CallbackMetadata;
                let amount, mpesaReceiptNumber, transactionDate, phoneNumber;

                callbackMetadata.Item.forEach((item) => {
                    if (item.Name === 'Amount') amount = item.Value;
                    if (item.Name === 'MpesaReceiptNumber')
                        mpesaReceiptNumber = item.Value;
                    if (item.Name === 'TransactionDate')
                        transactionDate = item.Value;
                    if (item.Name === 'PhoneNumber') phoneNumber = item.Value;
                });

                const transDate = transactionDate.toString();
                const formattedDate = new Date(
                    parseInt(transDate.substring(0, 4)),
                    parseInt(transDate.substring(4, 6)) - 1,
                    parseInt(transDate.substring(6, 8)),
                    parseInt(transDate.substring(8, 10)),
                    parseInt(transDate.substring(10, 12)),
                    parseInt(transDate.substring(12, 14))
                );

                Object.assign(paymentUpdateData, {
                    status: 'completed',
                    transactionId: mpesaReceiptNumber,
                    transactionTime: formattedDate,
                    amount: amount,
                    phoneNumber: phoneNumber
                        ? phoneNumber.toString()
                        : payment.phoneNumber
                });
            } else {
                Object.assign(paymentUpdateData, {
                    status: 'failed'
                });
            }

            await payment.update(paymentUpdateData);

            // Update invoice and order payment status if payment was successful
            if (resultCode === 0) {
                await this.updateInvoicePaymentStatus(payment.invoiceId);

                // Send order confirmation email with client portal link
                await this.sendOrderConfirmationEmail(
                    payment.invoiceId,
                    payment.phoneNumber
                );
            }

            return {
                status: 'success',
                message: 'Callback received successfully'
            };
        } catch (error) {
            console.log(error);
            return {
                status: 'success',
                message: 'Callback received successfully'
            };
        }
    }

    private async updateInvoicePaymentStatus(invoiceId: string) {
        try {
            // Find invoice by id
            const invoice = await firstValueFrom(
                this.ordersClient.send('crm.orders.invoices.findOne', {
                    invoiceId
                })
            );

            if (!invoice) {
                this.logger.error(`Invoice ${invoiceId} not found`);
                return;
            }

            if (invoice.paymentStatus === 'Paid') {
                this.logger.log(`Invoice ${invoiceId} is already fully paid`);
                return;
            }

            // Calculate total paid for this invoice
            const payments: any[] = await this.paymentModel.findAll({
                where: { invoiceId, status: 'completed' },
                attributes: [
                    [sequelize.fn('SUM', sequelize.col('amount')), 'totalPaid']
                ],
                raw: true
            });

            const totalPaid = parseFloat(payments[0].totalPaid || 0);
            const totalAmount = parseFloat(invoice.totalAmount);

            // Update invoice payment status if fully paid
            if (totalPaid >= totalAmount) {
                await firstValueFrom(
                    this.ordersClient.send('crm.orders.invoices.updateStatus', {
                        invoiceId,
                        status: 'Paid'
                    })
                );

                this.logger.log(
                    `Invoice ${invoiceId} payment status updated to Paid (Total: ${totalPaid}/${totalAmount})`
                );
            } else if (totalPaid > 0) {
                // Partially paid
                await firstValueFrom(
                    this.ordersClient.send('crm.orders.invoices.updateStatus', {
                        invoiceId,
                        status: 'Partial'
                    })
                );

                this.logger.log(
                    `Invoice ${invoiceId} payment status updated to Partial (Total: ${totalPaid}/${totalAmount})`
                );
            }
        } catch (error) {
            this.logger.error(
                `Error updating invoice payment status for ${invoiceId}:`,
                error.message
            );
        }
    }

    async checkStkStatus(userId: string, paymentId: string) {
        console.log('payment Id', paymentId);
        let payment: Payment | null = null;

        try {
            payment = await this.paymentModel.findOne({
                where: { id: paymentId }
            });

            if (!payment) {
                throw new NotFoundException('Payment not found');
            }

            if (payment.status !== 'pending') {
                return {
                    paymentId: payment.id,
                    status: payment.status,
                    transactionId: payment.transactionId,
                    amount: payment.amount,
                    timestamp: payment.transactionTime
                };
            }

            // Get the specific account used for this payment
            const accountId = payment.metadata?.accountId;
            const clientPaymentMethod = await this.clientPaymentMethodModel.findOne({
                where: accountId ? { id: accountId, userId } : { userId },
                include: [{ model: PaymentMethod, as: 'paymentMethod' }]
            });

            if (
                !clientPaymentMethod ||
                clientPaymentMethod.paymentMethod.code !== 'mpesa-1'
            ) {
                throw new NotFoundException(
                    'M-Pesa payment method not found for this user'
                );
            }

            const mpesaConfig = clientPaymentMethod.additionalInfo || {};

            const mpesaService = new Mpesa({
                shortcode: mpesaConfig.shortcode,
                consumerKey: mpesaConfig.consumerKey,
                consumerSecret: mpesaConfig.consumerSecret,
                passkey: mpesaConfig.passkey,
                environment: mpesaConfig.environment || 'sandbox'
            });

            const checkoutRequestId = payment.metadata?.checkoutRequestId;

            if (!checkoutRequestId) {
                throw new BadRequestException(
                    'No checkout request ID found for this payment'
                );
            }

            const queryResponse =
                await mpesaService.queryStkPush(checkoutRequestId);

            await payment.update({
                status: 'completed', // Default to completed for now
                metadata: {
                    ...payment.metadata,
                    statusQueryResponse: queryResponse,
                    statusQueryTime: new Date().toISOString()
                }
            });

            return {
                paymentId: payment.id,
                status: 'completed',
                queryResponse
            };
        } catch (error) {
            if (payment) {
                await payment.update({
                    status: 'failed' // Default to completed for now
                });
            }

            return {
                status: 'failed'
            };
        }
    }

    private async sendOrderConfirmationEmail(
        invoiceId: string,
        phoneNumber: string
    ) {
        try {
            // Find invoice by id
            const invoice = await firstValueFrom(
                this.ordersClient.send('crm.orders.invoices.findOne', {
                    invoiceId
                })
            );

            if (!invoice) {
                this.logger.error(
                    `Invoice ${invoiceId} not found for email confirmation`
                );
                return;
            }

            // Get order details
            const order = await firstValueFrom(
                this.ordersClient.send('crm.orders.findOne', {
                    orderId: invoice.orderId
                })
            );

            if (!order) {
                this.logger.error(`Order for invoice ${invoiceId} not found`);
                return;
            }

            // Get client and contact details
            const client = order.client;
            const contact = client?.contacts?.find(
                (c: any) => c.phone === phoneNumber
            );

            if (!contact) {
                this.logger.error(
                    `Contact with phone ${phoneNumber} not found for invoice ${invoiceId}`
                );
                return;
            }

            // Get client portal URL from environment
            const clientPortalUrl =
                this.configService.get('CLIENT_PORTAL_URL') ||
                'http://localhost:5173/client-portal/login';

            // Send the confirmation email
            const emailResult = await firstValueFrom(
                this.ordersClient.send(
                    'crm.orders.sendOrderConfirmationEmail',
                    {
                        to: contact.email,
                        contactName: contact.name,
                        invoiceNumber: invoice.invoiceNumber,
                        orderNumber: order.orderNumber,
                        totalAmount: invoice.totalAmount.toString(),
                        currency: 'KES',
                        clientPortalUrl
                    }
                )
            );

            if (emailResult.success) {
                this.logger.log(
                    `Order confirmation email sent successfully for invoice ${invoiceId}`
                );
            } else {
                this.logger.error(
                    `Failed to send order confirmation email for invoice ${invoiceId}: ${emailResult.error}`
                );
            }
        } catch (error) {
            this.logger.error(
                `Error sending order confirmation email for invoice ${invoiceId}:`,
                error.message
            );
        }
    }
}