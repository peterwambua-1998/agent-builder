import {
    Injectable,
    NotFoundException,
    BadRequestException,
    Logger,
    Inject
} from '@nestjs/common';
import { Payment } from '../models/payment.model';
import { ClientPaymentMethod } from '../models/client-payment-method.model';
import { PaymentMethod } from '../models/payment-method.model';
import { SetupPaystackDto } from './dto/setup-paystack.dto';
import { InitiatePaystackPaymentDto } from './dto/initiate-payment.dto';
import { PaystackService as PaystackUtil } from './paystack';
import { InjectModel } from '@nestjs/sequelize';
import { Op } from 'sequelize';
import { ClientProxy } from '@nestjs/microservices';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import sequelize from 'sequelize';

@Injectable()
export class PaystackService {
    private readonly logger = new Logger(PaystackService.name);

    constructor(
        @InjectModel(Payment)
        private readonly paymentModel: typeof Payment,

        @InjectModel(ClientPaymentMethod)
        private readonly clientPaymentMethodModel: typeof ClientPaymentMethod,

        @InjectModel(PaymentMethod)
        private readonly paymentMethodModel: typeof PaymentMethod,

        @Inject('ORDERS_SERVICE')
        private readonly ordersClient: ClientProxy,
        private readonly configService: ConfigService
    ) {}

    async setupPaystack(
        userId: string,
        projectId: string,
        setupPaystackDto: SetupPaystackDto
    ) {
        const { publicKey, secretKey, accountName, isDefault } =
            setupPaystackDto;

        // Find Paystack payment method from the system
        const paystackPaymentMethod = await this.paymentMethodModel.findOne({
            where: { code: 'paystack-1' }
        });

        if (!paystackPaymentMethod) {
            throw new NotFoundException(
                'Paystack payment method not found in the system'
            );
        }

        const additionalInfo = {
            publicKey,
            secretKey
        };

        // Create new Paystack account (no longer checking for existing)
        const clientPaymentMethod = await this.clientPaymentMethodModel.create({
            projectId,
            userId,
            paymentMethodId: paystackPaymentMethod.id,
            isDefault: isDefault === true,
            accountName: accountName || 'Paystack Integration',
            additionalInfo
        });

        // If this is set as default, update other Paystack accounts to not be default
        if (isDefault) {
            await this.clientPaymentMethodModel.update(
                { isDefault: false },
                {
                    where: {
                        userId,
                        projectId,
                        paymentMethodId: paystackPaymentMethod.id,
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
            projectId,
            additionalInfo: {
                publicKey: clientPaymentMethod.additionalInfo.publicKey,
                hasSecretKey: !!clientPaymentMethod.additionalInfo.secretKey
            }
        };
    }

    async updatePaystackConfig(
        userId: string,
        projectId: string,
        accountId: string,
        setupPaystackDto: SetupPaystackDto
    ) {
        const { publicKey, secretKey, accountName, isDefault } = setupPaystackDto;

        const paystackPaymentMethod = await this.paymentMethodModel.findOne({
            where: { code: 'paystack-1' }
        });

        if (!paystackPaymentMethod) {
            throw new NotFoundException(
                'Paystack payment method not found in the system'
            );
        }

        const clientPaymentMethod = await this.clientPaymentMethodModel.findOne({
            where: {
                id: accountId,
                userId,
                projectId,
                paymentMethodId: paystackPaymentMethod.id
            }
        });

        if (!clientPaymentMethod) {
            throw new NotFoundException('Paystack account not found');
        }

        const additionalInfo = {
            publicKey,
            ...(secretKey && { secretKey }), // Only update secret key if provided
            ...(clientPaymentMethod.additionalInfo || {})
        };

        await clientPaymentMethod.update({
            isDefault: isDefault === true,
            accountName: accountName || clientPaymentMethod.accountName,
            additionalInfo
        });

        // If this is set as default, update other Paystack accounts to not be default
        if (isDefault) {
            await this.clientPaymentMethodModel.update(
                { isDefault: false },
                {
                    where: {
                        userId,
                        projectId,
                        paymentMethodId: paystackPaymentMethod.id,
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
            projectId,
            additionalInfo: {
                publicKey: clientPaymentMethod.additionalInfo.publicKey,
                hasSecretKey: !!clientPaymentMethod.additionalInfo.secretKey
            }
        };
    }

    async getPaystackConfigs(userId: string, projectId: string) {
        try {
            const paystackPaymentMethod = await this.paymentMethodModel.findOne({
                where: { code: 'paystack-1' }
            });

            if (!paystackPaymentMethod) {
                throw new NotFoundException(
                    'Paystack payment method not found in system'
                );
            }

            const clientPaymentMethods = await this.clientPaymentMethodModel.findAll({
                where: {
                    userId,
                    paymentMethodId: paystackPaymentMethod.id,
                    projectId
                },
                order: [['createdAt', 'DESC']]
            });

            if (!clientPaymentMethods || clientPaymentMethods.length === 0) {
                throw new NotFoundException(
                    'Paystack configurations not found for this user'
                );
            }

            console.log('paypal method', JSON.stringify(clientPaymentMethods, null, 2))

            return clientPaymentMethods.map(config => ({
                id: config.id,
                userId: config.userId,
                paymentMethodId: config.paymentMethodId,
                isDefault: config.isDefault,
                accountName: config.accountName,
                createdAt: config.createdAt,
                lastActive: config.updatedAt,
                additionalInfo: {
                    publicKey: config.additionalInfo?.publicKey,
                    hasSecretKey: !!config.additionalInfo?.secretKey
                }
            }));
        } catch (error) {
            console.log(error);
            throw error;
        }
    }

    async getPaystackConfig(userId: string, projectId: string) {
        try {
            const paystackPaymentMethod = await this.paymentMethodModel.findOne({
                where: { code: 'paystack-1' }
            });

            if (!paystackPaymentMethod) {
                throw new NotFoundException(
                    'Paystack payment method not found in system'
                );
            }

            // Get default account or first account
            const clientPaymentMethod = await this.clientPaymentMethodModel.findOne({
                where: {
                    userId,
                    paymentMethodId: paystackPaymentMethod.id,
                    projectId
                },
                order: [
                    ['isDefault', 'DESC'],
                    ['createdAt', 'DESC']
                ]
            });

            if (!clientPaymentMethod) {
                throw new NotFoundException(
                    'Paystack configuration not found for this user'
                );
            }

            return {
                id: clientPaymentMethod.id,
                userId: clientPaymentMethod.userId,
                projectId: clientPaymentMethod.projectId,
                paymentMethodId: clientPaymentMethod.paymentMethodId,
                isDefault: clientPaymentMethod.isDefault,
                accountName: clientPaymentMethod.accountName,
                additionalInfo: {
                    publicKey: clientPaymentMethod.additionalInfo?.publicKey,
                    hasSecretKey: !!clientPaymentMethod.additionalInfo?.secretKey
                }
            };
        } catch (error) {
            this.logger.error('Error fetching Paystack config:', error);
            throw error;
        }
    }

    async deletePaystackConfig(
        userId: string,
        projectId: string,
        accountId: string
    ) {
        const paystackPaymentMethod = await this.paymentMethodModel.findOne({
            where: { code: 'paystack-1' }
        });

        if (!paystackPaymentMethod) {
            throw new NotFoundException(
                'Paystack payment method not found in the system'
            );
        }

        const clientPaymentMethod = await this.clientPaymentMethodModel.findOne({
            where: {
                id: accountId,
                userId,
                projectId,
                paymentMethodId: paystackPaymentMethod.id
            }
        });

        if (!clientPaymentMethod) {
            throw new NotFoundException('Paystack account not found');
        }

        await clientPaymentMethod.destroy();

        return {
            success: true,
            message: 'Paystack account deleted successfully'
        };
    }

    async initiatePayment(
        userId: string,
        projectId: string,
        initiatePaymentDto: InitiatePaystackPaymentDto
    ) {
        const payload = initiatePaymentDto as any;
        let {
            amount,
            email,
            invoiceId,
            description,
            name,
            phone,
            currency,
            callbackUrl,
            accountId,
            metadata
        } = payload;

        if (!invoiceId && metadata && metadata.invoiceId) {
            invoiceId = metadata.invoiceId;
        }

        if (!invoiceId) {
            throw new BadRequestException('Invoice ID is required');
        }

        const paystackPaymentMethod = await this.paymentMethodModel.findOne({
            where: { code: 'paystack-1' }
        });

        if (!paystackPaymentMethod) {
            throw new NotFoundException('Paystack payment method not found');
        }

        let clientPaymentMethod;

        if (accountId) {
            // Use specific account if provided
            clientPaymentMethod = await this.clientPaymentMethodModel.findOne({
                where: {
                    id: accountId,
                    userId,
                    projectId,
                    paymentMethodId: paystackPaymentMethod.id
                }
            });
        } else {
            // Use default account or first account
            clientPaymentMethod = await this.clientPaymentMethodModel.findOne({
                where: {
                    userId,
                    projectId,
                    paymentMethodId: paystackPaymentMethod.id
                },
                order: [
                    ['isDefault', 'DESC'],
                    ['createdAt', 'DESC']
                ]
            });
        }

        if (!clientPaymentMethod) {
            throw new NotFoundException(
                'Paystack payment method not found for this user'
            );
        }

        const paystackConfig = clientPaymentMethod.additionalInfo || {};
        if (!paystackConfig.publicKey || !paystackConfig.secretKey) {
            throw new BadRequestException(
                'Incomplete Paystack configuration. Please provide public key and secret key.'
            );
        }

        const paystackService = new PaystackUtil({
            publicKey: paystackConfig.publicKey,
            secretKey: paystackConfig.secretKey
        });

        const paymentReference = `INV-${invoiceId}-${Date.now().toString().slice(-6)}`;

        const payment = await this.paymentModel.create({
            invoiceId: invoiceId,
            clientId: userId,
            paymentMethodId: clientPaymentMethod.paymentMethodId,
            amount: Number(amount),
            status: 'pending',
            referenceNumber: paymentReference,
            phoneNumber: phone,
            customerName: name,
            metadata: {
                requestType: 'paystack_initialize',
                initiatedAt: new Date().toISOString(),
                accountId: clientPaymentMethod.id
            }
        });

        const initializeResponse = await paystackService.initializeTransaction({
            amount,
            email,
            currency,
            reference: paymentReference,
            invoiceId,
            description: description || `Payment for Invoice ${invoiceId}`,
            callbackUrl: `${process.env.FRONTEND_URL}/payment/success?status=success`
        });

        console.log('intiate res', initializeResponse);

        if (!initializeResponse.status) {
            throw new BadRequestException(
                initializeResponse.message ||
                    'Failed to initialize Paystack transaction'
            );
        }

        await payment.update({
            transactionId: initializeResponse.data.reference,
            metadata: {
                ...payment.metadata,
                authorizationUrl: initializeResponse.data.authorization_url,
                accessCode: initializeResponse.data.access_code,
                paystackReference: initializeResponse.data.reference
            }
        });

        return {
            paymentId: payment.id,
            authorizationUrl: initializeResponse.data.authorization_url,
            accessCode: initializeResponse.data.access_code,
            reference: initializeResponse.data.reference,
            key: paystackConfig.publicKey,
            message: 'Paystack transaction initialized successfully'
        };
    }

    async handleWebhook(
        userId: string,
        paymentId: string,
        signature: string,
        rawBody: string
    ) {
        this.logger.log('Paystack webhook received:', { userId, paymentId });

        const payment = await this.paymentModel.findOne({
            where: { id: paymentId, clientId: userId }
        });

        if (!payment) {
            this.logger.error(
                `Payment with ID ${paymentId} not found for user ${userId}`
            );
            return;
        }

        // Get the specific account used for this payment
        const accountId = payment.metadata?.accountId;
        const clientPaymentMethod = await this.clientPaymentMethodModel.findOne({
            where: accountId ? { id: accountId, userId } : { userId },
            include: [{ model: PaymentMethod, as: 'paymentMethod' }]
        });

        if (
            !clientPaymentMethod ||
            clientPaymentMethod.paymentMethod.code !== 'paystack-1'
        ) {
            throw new NotFoundException(
                'Paystack payment method not found for this user'
            );
        }

        const paystackConfig = clientPaymentMethod.additionalInfo || {};
        const paystackService = new PaystackUtil({
            publicKey: paystackConfig.publicKey,
            secretKey: paystackConfig.secretKey
        });

        try {
            const isValid = paystackService.verifyWebhookSignature(
                signature,
                rawBody
            );

            if (!isValid) {
                throw new Error('Invalid webhook signature');
            }

            const webhookEvent = JSON.parse(rawBody);

            const paymentUpdateData: any = {
                metadata: {
                    ...payment.metadata,
                    webhookReceived: true,
                    webhookTime: new Date().toISOString(),
                    eventType: webhookEvent.event,
                    eventId: webhookEvent.data.id,
                    fullWebhook: webhookEvent
                }
            };

            if (webhookEvent.event === 'charge.success') {
                const transactionData = webhookEvent.data;
                Object.assign(paymentUpdateData, {
                    status: 'completed',
                    transactionId: transactionData.reference,
                    transactionTime: new Date(transactionData.paid_at),
                    amount: transactionData.amount / 100,
                    phoneNumber: transactionData.customer?.phone,
                    customerName:
                        transactionData.customer?.first_name +
                        ' ' +
                        transactionData.customer?.last_name,
                    metadata: {
                        ...paymentUpdateData.metadata,
                        paystackStatus: transactionData.status,
                        paystackGatewayResponse:
                            transactionData.gateway_response,
                        paystackChannel: transactionData.channel
                    }
                });
            } else if (webhookEvent.event === 'charge.failed') {
                Object.assign(paymentUpdateData, {
                    status: 'failed',
                    metadata: {
                        ...paymentUpdateData.metadata,
                        failureReason: webhookEvent.data.gateway_response
                    }
                });
            }

            await payment.update(paymentUpdateData);

            if (paymentUpdateData.status === 'completed') {
                await this.updateInvoicePaymentStatus(payment.invoiceId);
            }
        } catch (error) {
            this.logger.error('Error processing webhook:', error);
            await payment.update({
                metadata: {
                    ...payment.metadata,
                    webhookError: error.message,
                    webhookErrorTime: new Date().toISOString()
                }
            });
        }
    }

    async checkPaymentStatus(userId: string, paymentId: string) {
        const payment = await this.paymentModel.findOne({
            where: { id: paymentId, clientId: userId }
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
            clientPaymentMethod.paymentMethod.code !== 'paystack-1'
        ) {
            throw new NotFoundException(
                'Paystack payment method not found for this user'
            );
        }

        const paystackConfig = clientPaymentMethod.additionalInfo || {};
        const paystackService = new PaystackUtil({
            publicKey: paystackConfig.publicKey,
            secretKey: paystackConfig.secretKey
        });

        const reference = payment.transactionId;
        if (!reference) {
            throw new BadRequestException(
                'No transaction reference found for this payment'
            );
        }

        const verifyResponse =
            await paystackService.verifyTransaction(reference);

        const paymentUpdateData: any = {
            metadata: {
                ...payment.metadata,
                statusCheckResponse: verifyResponse,
                statusCheckTime: new Date().toISOString()
            }
        };

        if (verifyResponse.status && verifyResponse.data.status === 'success') {
            const transactionData = verifyResponse.data;
            Object.assign(paymentUpdateData, {
                status: 'completed',
                transactionId: transactionData.reference,
                transactionTime: new Date(transactionData.paid_at),
                amount: transactionData.amount / 100,
                phoneNumber: transactionData.customer?.phone,
                customerName:
                    transactionData.customer?.first_name +
                    ' ' +
                    transactionData.customer?.last_name
            });
        } else if (
            verifyResponse.status &&
            verifyResponse.data.status === 'failed'
        ) {
            Object.assign(paymentUpdateData, {
                status: 'failed',
                metadata: {
                    ...paymentUpdateData.metadata,
                    failureReason: verifyResponse.data.gateway_response
                }
            });
        }

        await payment.update(paymentUpdateData);

        if (paymentUpdateData.status === 'completed') {
            await this.updateInvoicePaymentStatus(payment.invoiceId);
        }

        return {
            paymentId: payment.id,
            status: payment.status,
            paystackStatus: verifyResponse.data.status,
            gatewayResponse: verifyResponse.data.gateway_response
        };
    }

    async verifyReference(reference: string) {
        const payment = await this.paymentModel.findOne({
            where: {
                [Op.or]: [
                    { referenceNumber: reference },
                    { transactionId: reference }
                ]
            }
        });

        if (!payment) {
            throw new NotFoundException('Payment not found for reference');
        }

        return this.checkPaymentStatus(payment.clientId, payment.id);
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
}