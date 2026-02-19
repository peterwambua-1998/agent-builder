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
import { SetupPaypalDto } from './dto/setup-paypal.dto';
import { InitiatePaypalPaymentDto } from './dto/initiate-payment.dto';
import { PaypalClient } from './paypal';
import { InjectModel } from '@nestjs/sequelize';
import { Op } from 'sequelize';
import { ClientProxy } from '@nestjs/microservices';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import sequelize from 'sequelize';

@Injectable()
export class PaypalService {
    private readonly logger = new Logger(PaypalService.name);
    private paypalClient: PaypalClient;

    constructor(
        @InjectModel(Payment) private readonly paymentModel: typeof Payment,
        @InjectModel(ClientPaymentMethod)
        private readonly clientPaymentMethodModel: typeof ClientPaymentMethod,
        @InjectModel(PaymentMethod)
        private readonly paymentMethodModel: typeof PaymentMethod,
        @Inject('ORDERS_SERVICE')
        private readonly ordersClient: ClientProxy,
        private readonly configService: ConfigService
    ) {
        const platformClientId = process.env.PAYPAL_CLIENT_ID;
        const platformClientSecret = process.env.PAYPAL_CLIENT_SECRET;
        const platformWebhookId = process.env.PAYPAL_WEBHOOK_ID;
        const paypalEnvironment = process.env.PAYPAL_ENVIRONMENT || 'sandbox';

        if (!platformClientId || !platformClientSecret) {
            this.logger.error(
                'Missing PayPal platform client ID or client secret environment variables.'
            );
            throw new Error('PayPal platform credentials are not configured.');
        }

        this.paypalClient = new PaypalClient({
            clientId: platformClientId,
            clientSecret: platformClientSecret,
            environment: paypalEnvironment as 'sandbox' | 'live',
            webhookId: platformWebhookId
        });
    }
    async startPaypalOnboarding(
        userId: string,
        projectId: string,
        returnUrl: string
    ) {
        this.logger.log(
            `Initiating PayPal onboarding for user ${userId} in project ${projectId}`
        );
        this.logger.log(`Return URL being sent to PayPal: ${returnUrl}`);

        try {
            const paypalPaymentMethod = await this.paymentMethodModel.findOne({
                where: { code: 'paypal-1' }
            });
            if (!paypalPaymentMethod) {
                throw new NotFoundException(
                    'PayPal payment method not found in the system.'
                );
            }

            // Create a new placeholder entry for the onboarding process
            const clientPaymentMethod = await this.clientPaymentMethodModel.create({
                projectId,
                userId,
                paymentMethodId: paypalPaymentMethod.id,
                isDefault: false,
                accountName: 'PayPal (Connecting)',
                additionalInfo: {
                    environment: this.paypalClient['config'].environment,
                    status: 'onboarding_initiated'
                }
            });

            const actionUrl = await this.paypalClient.createPartnerReferral(
                userId,
                projectId,
                returnUrl
            );
            
            return { 
                actionUrl, 
                clientPaymentMethodId: clientPaymentMethod.id 
            };
        } catch (error) {
            this.logger.error(
                `Error starting PayPal onboarding for user ${userId}:`,
                error
            );
            throw error;
        }
    }

/**
 * UPDATED: Handle PayPal callback with merchant credentials retrieval
 * This version attempts to get the merchant's Client ID and Secret in addition to access tokens
 */
async handlePaypalCallback(
    merchantId: string,
    merchantIdInPayPal: string,
    authCode?: string,
    sharedId?: string
) {
    console.log('📩 handlePaypalCallback (Service): Method called');
    console.log('📩 handlePaypalCallback (Service): Tracking ID (merchantId):', merchantId);
    console.log('📩 handlePaypalCallback (Service): PayPal Merchant ID:', merchantIdInPayPal);
    console.log('📩 handlePaypalCallback (Service): Auth Code:', authCode ? 'Provided' : 'Not provided');
    console.log('📩 handlePaypalCallback (Service): Shared ID:', sharedId);

    this.logger.log('Handling PayPal Partner callback');

    // Validate required parameters
    if (!merchantId || !merchantIdInPayPal) {
        console.error('❌ handlePaypalCallback (Service): Missing required parameters');
        throw new Error('Missing merchant tracking id or PayPal merchant id');
    }

    // Extract userId and projectId from tracking ID
    const [userId, projectId] = merchantId.split(':');
    console.log('👤 handlePaypalCallback (Service): User ID extracted:', userId);
    console.log('📁 handlePaypalCallback (Service): Project ID extracted:', projectId);

    if (!userId || !projectId) {
        console.error('❌ handlePaypalCallback (Service): Failed to parse tracking ID');
        throw new Error('Invalid merchant tracking id from PayPal');
    }

    // Find PayPal payment method in database
    console.log('🔍 handlePaypalCallback (Service): Looking up PayPal payment method');
    const paypalPaymentMethod = await this.paymentMethodModel.findOne({
        where: { code: 'paypal-1' }
    });

    if (!paypalPaymentMethod) {
        console.error('❌ handlePaypalCallback (Service): PayPal payment method not found in database');
        throw new NotFoundException('PayPal payment method not found');
    }
    console.log('✅ handlePaypalCallback (Service): Payment method found:', paypalPaymentMethod.id);

    // Find client payment method
    console.log('🔍 handlePaypalCallback (Service): Looking up client payment method');
    const clientPaymentMethod = await this.clientPaymentMethodModel.findOne({
        where: {
            userId,
            projectId,
            paymentMethodId: paypalPaymentMethod.id
        },
        order: [['createdAt', 'DESC']]
    });

    if (!clientPaymentMethod) {
        console.error('❌ handlePaypalCallback (Service): Client payment method not found');
        throw new NotFoundException(
            'PayPal onboarding not initiated for this user/project'
        );
    }
    console.log('✅ handlePaypalCallback (Service): Client payment method found:', clientPaymentMethod.id);

    // Get Partner Merchant ID from environment
    const partnerId = process.env.PAYPAL_PARTNER_MERCHANT_ID;
    
    // Attempt to get merchant credentials (Client ID and Secret)
    let credentials;
    if (partnerId) {
        console.log('🔐 handlePaypalCallback (Service): Attempting to retrieve merchant credentials');
        console.log('🔐 handlePaypalCallback (Service): Partner ID:', partnerId);
        
        try {
            credentials = await this.paypalClient.getMerchantCredentials(
                merchantIdInPayPal,
                partnerId
            );
            
            console.log('✅ handlePaypalCallback (Service): Merchant credentials obtained successfully');
            console.log('🔑 handlePaypalCallback (Service): Client ID:', credentials.client_id ? `${credentials.client_id.substring(0, 10)}...` : 'undefined');
            console.log('🔑 handlePaypalCallback (Service): Has Client Secret:', !!credentials.client_secret);
            console.log('🆔 handlePaypalCallback (Service): Payer ID:', credentials.payer_id);
        } catch (error) {
            console.warn('⚠️ handlePaypalCallback (Service): Failed to get merchant credentials:', error.message);
            console.warn('⚠️ handlePaypalCallback (Service): This might be because:');
            console.warn('   1. You are not a certified PayPal partner');
            console.warn('   2. The merchant integration is not yet ready');
            console.warn('   3. Required permissions were not granted during onboarding');
            console.warn('⚠️ handlePaypalCallback (Service): Continuing with access token approach only');
        }
    } else {
        console.warn('⚠️ handlePaypalCallback (Service): PAYPAL_PARTNER_MERCHANT_ID not configured');
        console.warn('⚠️ handlePaypalCallback (Service): Cannot retrieve merchant credentials');
    }

    // Get merchant access token (for immediate API access)
    let tokenData;
    console.log('🔑 handlePaypalCallback (Service): Getting merchant access token using target_subject approach');
    
    try {
        tokenData = await this.paypalClient.getMerchantAccessToken(merchantIdInPayPal);
        
        console.log('✅ handlePaypalCallback (Service): Merchant tokens obtained successfully');
        console.log('🔑 handlePaypalCallback (Service): Access token:', tokenData.access_token ? `${tokenData.access_token.substring(0, 20)}...` : 'undefined');
        console.log('🔑 handlePaypalCallback (Service): Refresh token:', tokenData.refresh_token ? `${tokenData.refresh_token.substring(0, 20)}...` : 'undefined');
        console.log('⏱️ handlePaypalCallback (Service): Expires in:', tokenData.expires_in, 'seconds');
    } catch (error) {
        console.error('❌ handlePaypalCallback (Service): Failed to get merchant tokens:', error);
        this.logger.error('Failed to get merchant access token', error);
        
        throw new BadRequestException(
            'Failed to obtain PayPal merchant tokens. Please try reconnecting your PayPal account.'
        );
    }

    // Prepare update data
    console.log('💾 handlePaypalCallback (Service): Updating client payment method');
    
    const updateData: any = {
        accountName: `PayPal (${merchantIdInPayPal})`,
        additionalInfo: {
            ...clientPaymentMethod.additionalInfo,
            merchantId: merchantIdInPayPal,
            status: 'connected',
            environment: this.paypalClient['config'].environment,
            connectedAt: new Date().toISOString()
        }
    };

    // Add merchant credentials if available
    if (credentials) {
        console.log('💾 handlePaypalCallback (Service): Adding merchant credentials to update');
        
        updateData.additionalInfo.clientId = credentials.client_id;
        updateData.additionalInfo.clientSecret = credentials.client_secret;
        updateData.additionalInfo.payerId = credentials.payer_id;
        updateData.additionalInfo.hasCredentials = true;
        
        console.log('✅ handlePaypalCallback (Service): Merchant credentials added');
        console.log('🔑 handlePaypalCallback (Service): Stored Client ID:', credentials.client_id ? `${credentials.client_id.substring(0, 10)}...` : 'undefined');
        console.log('🔑 handlePaypalCallback (Service): Stored Client Secret:', credentials.client_secret ? '***hidden***' : 'undefined');
    } else {
        console.log('ℹ️ handlePaypalCallback (Service): No merchant credentials available');
        updateData.additionalInfo.hasCredentials = false;
    }

    // Add token data
    if (tokenData) {
        console.log('💾 handlePaypalCallback (Service): Adding token data to update');
        
        const tokenExpiry = Date.now() + tokenData.expires_in * 1000 - 5 * 60 * 1000; // 5 min buffer
        
        updateData.additionalInfo.accessToken = tokenData.access_token;
        updateData.additionalInfo.refreshToken = tokenData.refresh_token;
        updateData.additionalInfo.tokenExpiry = tokenExpiry;
        updateData.additionalInfo.tokenType = 'Bearer';
        
        console.log('✅ handlePaypalCallback (Service): Token data added');
        console.log('📅 handlePaypalCallback (Service): Token expires at:', new Date(tokenExpiry).toISOString());
    }

    // Update database
    await clientPaymentMethod.update(updateData);
    console.log('✅ handlePaypalCallback (Service): Client payment method updated successfully');

    this.logger.log(
        `PayPal connected for user ${userId}, project ${projectId}`
    );

    // Log summary of what was obtained
    console.log('📊 handlePaypalCallback (Service): Connection Summary:');
    console.log('   ✅ Merchant ID:', merchantIdInPayPal);
    console.log('   ✅ Access Token:', tokenData ? 'Obtained' : 'Not obtained');
    console.log('   ✅ Refresh Token:', tokenData?.refresh_token ? 'Obtained' : 'Not obtained');
    console.log('   ✅ Client ID:', credentials?.client_id ? 'Obtained' : 'Not obtained');
    console.log('   ✅ Client Secret:', credentials?.client_secret ? 'Obtained' : 'Not obtained');
    console.log('   ✅ Has Credentials:', !!credentials);
    console.log('   ✅ Token Expiry:', tokenData ? new Date(Date.now() + tokenData.expires_in * 1000).toISOString() : 'N/A');

    console.log('📤 handlePaypalCallback (Service): Returning updated client payment method');
    
    return clientPaymentMethod;
}

private async getMerchantAccessToken(
    userId: string,
    projectId: string,
    paymentMethodId: string
): Promise<string> {
    const clientPaymentMethod = await this.clientPaymentMethodModel.findOne({
        where: { userId, projectId, paymentMethodId },
        order: [['isDefault', 'DESC'], ['createdAt', 'DESC']]
    });

    if (!clientPaymentMethod?.additionalInfo) {
        throw new NotFoundException('PayPal not connected');
    }

    const info = clientPaymentMethod.additionalInfo;
    const merchantId = info.merchantId;

    // Check if current token is valid
    if (info.accessToken && info.tokenExpiry > Date.now()) {
        console.log('✅ Using cached token');
        return info.accessToken;
    }

    console.log('🔄 Token expired, getting new token...');
    
    // Always use target_subject since refresh token is null
    const tokenData = await this.paypalClient.getMerchantAccessToken(merchantId);

    // Update database
    await clientPaymentMethod.update({
        additionalInfo: {
            ...info,
            accessToken: tokenData.access_token,
            tokenExpiry: Date.now() + tokenData.expires_in * 1000 - 5 * 60 * 1000
        }
    });

    console.log('✅ Token refreshed successfully');
    return tokenData.access_token;
}
    async setupPaypal(
        userId: string,
        projectId: string,
        setupPaypalDto: SetupPaypalDto
    ) {
        const { accountName, isDefault } = setupPaypalDto;
        const paypalPaymentMethod = await this.paymentMethodModel.findOne({
            where: { code: 'paypal-1' }
        });
        if (!paypalPaymentMethod) {
            throw new NotFoundException(
                'PayPal payment method not found in the system'
            );
        }

        let clientPaymentMethod = await this.clientPaymentMethodModel.findOne({
            where: {
                userId,
                paymentMethodId: paypalPaymentMethod.id,
                projectId
            },
            order: [
                ['isDefault', 'DESC'],
                ['createdAt', 'DESC']
            ]
        });

        if (!clientPaymentMethod) {
            throw new NotFoundException(
                'PayPal configuration not found for this user. Please connect first.'
            );
        }

        await clientPaymentMethod.update({
            isDefault: isDefault === true,
            accountName: accountName || clientPaymentMethod.accountName
        });

        if (isDefault) {
            await this.clientPaymentMethodModel.update(
                { isDefault: false },
                {
                    where: {
                        userId,
                        projectId,
                        paymentMethodId: paypalPaymentMethod.id,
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
            additionalInfo: {
                merchantId: clientPaymentMethod.additionalInfo?.merchantId,
                environment: clientPaymentMethod.additionalInfo?.environment,
                hasAccessToken:
                    !!clientPaymentMethod.additionalInfo?.accessToken,
                hasRefreshToken:
                    !!clientPaymentMethod.additionalInfo?.refreshToken,
                status: clientPaymentMethod.additionalInfo?.status
            }
        };
    }

    async updatePaypalConfig(
        userId: string,
        projectId: string,
        accountId: string,
        setupPaypalDto: SetupPaypalDto
    ) {
        const { accountName, isDefault } = setupPaypalDto;

        const paypalPaymentMethod = await this.paymentMethodModel.findOne({
            where: { code: 'paypal-1' }
        });

        if (!paypalPaymentMethod) {
            throw new NotFoundException(
                'PayPal payment method not found in the system'
            );
        }

        const clientPaymentMethod = await this.clientPaymentMethodModel.findOne({
            where: {
                id: accountId,
                userId,
                projectId,
                paymentMethodId: paypalPaymentMethod.id
            }
        });

        if (!clientPaymentMethod) {
            throw new NotFoundException('PayPal account not found');
        }

        await clientPaymentMethod.update({
            isDefault: isDefault === true,
            accountName: accountName || clientPaymentMethod.accountName
        });

        if (isDefault) {
            await this.clientPaymentMethodModel.update(
                { isDefault: false },
                {
                    where: {
                        userId,
                        projectId,
                        paymentMethodId: paypalPaymentMethod.id,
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
                merchantId: clientPaymentMethod.additionalInfo?.merchantId,
                environment: clientPaymentMethod.additionalInfo?.environment,
                hasAccessToken: !!clientPaymentMethod.additionalInfo?.accessToken,
                hasRefreshToken: !!clientPaymentMethod.additionalInfo?.refreshToken,
                status: clientPaymentMethod.additionalInfo?.status
            }
        };
    }

    async getPaypalConfigs(userId: string, projectId: string) {
        try {
            const paypalPaymentMethod = await this.paymentMethodModel.findOne({
                where: { code: 'paypal-1' }
            });

            if (!paypalPaymentMethod) {
                throw new NotFoundException(
                    'PayPal payment method not found in system'
                );
            }

            const clientPaymentMethods = await this.clientPaymentMethodModel.findAll({
                where: {
                    userId,
                    paymentMethodId: paypalPaymentMethod.id,
                    projectId
                },
                order: [['createdAt', 'DESC']]
            });

            if (!clientPaymentMethods || clientPaymentMethods.length === 0) {
                throw new NotFoundException(
                    'PayPal configurations not found for this user'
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
                    merchantId: config.additionalInfo?.merchantId,
                    environment: config.additionalInfo?.environment || 'sandbox',
                    hasAccessToken: !!config.additionalInfo?.accessToken,
                    hasRefreshToken: !!config.additionalInfo?.refreshToken,
                    status: config.additionalInfo?.status || 'disconnected'
                }
            }));
        } catch (error) {
            console.log(error);
            throw error;
        }
    }

    async getPaypalConfig(userId: string, projectId: string) {
        try {
            const paypalPaymentMethod = await this.paymentMethodModel.findOne({
                where: { code: 'paypal-1' }
            });
            if (!paypalPaymentMethod) {
                throw new NotFoundException(
                    'PayPal payment method not found in system'
                );
            }

            const clientPaymentMethod = await this.clientPaymentMethodModel.findOne({
                where: {
                    userId,
                    paymentMethodId: paypalPaymentMethod.id,
                    projectId
                },
                order: [
                    ['isDefault', 'DESC'],
                    ['createdAt', 'DESC']
                ]
            });

            if (!clientPaymentMethod) {
                throw new NotFoundException(
                    'PayPal configuration not found for this user'
                );
            }

            return {
                id: clientPaymentMethod.id,
                userId: clientPaymentMethod.userId,
                paymentMethodId: clientPaymentMethod.paymentMethodId,
                isDefault: clientPaymentMethod.isDefault,
                accountName: clientPaymentMethod.accountName,
                additionalInfo: {
                    merchantId: clientPaymentMethod.additionalInfo?.merchantId,
                    environment:
                        clientPaymentMethod.additionalInfo?.environment ||
                        'sandbox',
                    hasAccessToken:
                        !!clientPaymentMethod.additionalInfo?.accessToken,
                    hasRefreshToken:
                        !!clientPaymentMethod.additionalInfo?.refreshToken,
                    status:
                        clientPaymentMethod.additionalInfo?.status ||
                        'disconnected'
                }
            };
        } catch (error) {
            this.logger.error('Error getting PayPal config:', error);
            throw error;
        }
    }

    async deletePaypalConfig(
        userId: string,
        projectId: string,
        accountId: string
    ) {
        const paypalPaymentMethod = await this.paymentMethodModel.findOne({
            where: { code: 'paypal-1' }
        });

        if (!paypalPaymentMethod) {
            throw new NotFoundException(
                'PayPal payment method not found in the system'
            );
        }

        const clientPaymentMethod = await this.clientPaymentMethodModel.findOne({
            where: {
                id: accountId,
                userId,
                projectId,
                paymentMethodId: paypalPaymentMethod.id
            }
        });

        if (!clientPaymentMethod) {
            throw new NotFoundException('PayPal account not found');
        }

        await clientPaymentMethod.destroy();

        return {
            success: true,
            message: 'PayPal account deleted successfully'
        };
    }

    /**
     * UPDATED: Use the new getMerchantAccessToken method
     */
    async initiatePayment(
        userId: string,
        projectId: string,
        initiatePaymentDto: InitiatePaypalPaymentDto
    ) {
        const {
            amount,
            currency,
            invoiceId,
            description,
            customer,
            successUrl,
            cancelUrl,
            items,
            accountId
        } = initiatePaymentDto;

    

        const paypalPaymentMethod = await this.paymentMethodModel.findOne({
            where: { code: 'paypal-1' }
        });

        if (!paypalPaymentMethod) {
            throw new NotFoundException('PayPal payment method not found');
        }

        let clientPaymentMethod;

        if (accountId) {
            clientPaymentMethod = await this.clientPaymentMethodModel.findOne({
                where: {
                    id: accountId,
                    userId,
                    projectId,
                    paymentMethodId: paypalPaymentMethod.id
                }
            });
        } else {
            clientPaymentMethod = await this.clientPaymentMethodModel.findOne({
                where: {
                    userId,
                    projectId,
                    paymentMethodId: paypalPaymentMethod.id
                },
                order: [
                    ['isDefault', 'DESC'],
                ]
            });
        }

        if (!clientPaymentMethod) {
            throw new NotFoundException(
                'PayPal payment method not found for this user or not configured.'
            );
        }

        console.log('paypal accounr', clientPaymentMethod)

        const paypalConfig = clientPaymentMethod.additionalInfo || {};
        const merchantId = paypalConfig.merchantId;

        if (!merchantId) {
            throw new BadRequestException(
                'PayPal account not fully connected. Please complete the onboarding.'
            );
        }

        // Use the new getMerchantAccessToken method
        const subscriberAccessToken = await this.getMerchantAccessToken(
            userId,
            projectId,
            paypalPaymentMethod.id
        );

        const paymentReference = `INV-${invoiceId}-${Date.now().toString().slice(-6)}`;
        const payment = await this.paymentModel.create({
            invoiceId: invoiceId,
            clientId: userId,
            paymentMethodId: clientPaymentMethod.paymentMethodId,
            amount: Number(amount),
            status: 'pending',
            referenceNumber: paymentReference,
            metadata: {
                requestType: 'paypal_order',
                initiatedAt: new Date().toISOString(),
                accountId: clientPaymentMethod.id
            }
        });

        const brandName = customer?.name || 'Your Store';
        const orderResponse = await this.paypalClient.createOrder(
            {
                amount,
                currency,
                invoiceId,
                description: description || `Payment for Invoice ${invoiceId}`,
                referenceNumber: paymentReference,
                successUrl,
                cancelUrl,
                brandName,
                items
            },
            merchantId,
            subscriberAccessToken
        );

        await payment.update({
            transactionId: orderResponse.id,
            metadata: {
                ...payment.metadata,
                orderId: orderResponse.id,
                orderStatus: orderResponse.status,
                links: orderResponse.links
            }
        });

        const approvalUrl = orderResponse.links.find(
            (link: any) => link.rel === 'approve'
        )?.href;

        console.log('approval url', approvalUrl);
        return {
            paymentId: payment.id,
            orderId: orderResponse.id,
            status: orderResponse.status,
            approvalUrl,
            message: 'PayPal order created successfully'
        };
    }

    async handleWebhook(
        userId: string,
        paymentId: string,
        headers: any,
        rawBody: string
    ) {
        this.logger.log('PayPal webhook received:', { userId, paymentId });
        const payment = await this.paymentModel.findOne({
            where: { id: paymentId, clientId: userId }
        });
        if (!payment) {
            this.logger.error(
                `Payment with ID ${paymentId} not found for user ${userId}`
            );
            return;
        }

        try {
            const isValid = await this.paypalClient.verifyWebhookSignature(
                headers,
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
                    eventType: webhookEvent.event_type,
                    eventId: webhookEvent.id
                }
            };

            if (webhookEvent.event_type === 'CHECKOUT.ORDER.APPROVED') {
                Object.assign(paymentUpdateData, {
                    metadata: {
                        ...paymentUpdateData.metadata,
                        orderStatus: 'APPROVED'
                    }
                });
            } else if (
                webhookEvent.event_type === 'PAYMENT.CAPTURE.COMPLETED'
            ) {
                const captureDetails = webhookEvent.resource;
                Object.assign(paymentUpdateData, {
                    status: 'completed',
                    transactionId: captureDetails.id,
                    transactionTime: new Date(),
                    metadata: {
                        ...paymentUpdateData.metadata,
                        captureId: captureDetails.id,
                        captureStatus: captureDetails.status,
                        payerEmail: webhookEvent.resource?.payer?.email_address
                    }
                });
            } else if (
                webhookEvent.event_type === 'PAYMENT.CAPTURE.DENIED' ||
                webhookEvent.event_type === 'PAYMENT.CAPTURE.REFUNDED'
            ) {
                Object.assign(paymentUpdateData, {
                    status: 'failed',
                    metadata: {
                        ...paymentUpdateData.metadata,
                        failureReason: webhookEvent.event_type
                    }
                });
            }
            await payment.update(paymentUpdateData);

            if (paymentUpdateData.status === 'completed') {
                await this.updateInvoicePaymentStatus(payment.invoiceId);
            }
        } catch (error: any) {
            this.logger.error('Error processing webhook:', error.message);
            await payment.update({
                metadata: {
                    ...payment.metadata,
                    webhookError: error.message,
                    webhookErrorTime: new Date().toISOString()
                }
            });
        }
    }

    /**
     * UPDATED: Use the new getMerchantAccessToken method
     */
    async capturePayment(userId: string, paymentId: string) {
        const payment = await this.paymentModel.findOne({
            where: { id: paymentId, clientId: userId }
        });
        if (!payment) {
            throw new NotFoundException('Payment not found');
        }

        const paypalPaymentMethod = await this.paymentMethodModel.findOne({
            where: { code: 'paypal-1' }
        });

        if (!paypalPaymentMethod) {
            throw new NotFoundException('PayPal payment method not found');
        }

        // Get the specific account used for this payment
        const accountId = payment.metadata?.accountId;
        const clientPaymentMethod = await this.clientPaymentMethodModel.findOne({
            where: accountId ? { id: accountId, userId } : { userId, paymentMethodId: paypalPaymentMethod.id },
            include: [{ model: this.paymentMethodModel, as: 'paymentMethod' }]
        });

        if (
            !clientPaymentMethod ||
            clientPaymentMethod.paymentMethod.code !== 'paypal-1'
        ) {
            throw new NotFoundException(
                'PayPal payment method not found for this user or not configured.'
            );
        }

        // Extract projectId from payment or client payment method
        const projectId = clientPaymentMethod.projectId;

        // Use the new getMerchantAccessToken method
        const subscriberAccessToken = await this.getMerchantAccessToken(
            userId,
            projectId,
            paypalPaymentMethod.id
        );

        const orderId = payment.transactionId;
        if (!orderId) {
            throw new BadRequestException('No order ID found for this payment');
        }

        const captureResponse = await this.paypalClient.captureOrder(
            orderId,
            subscriberAccessToken
        );
        const captureDetails =
            captureResponse.purchase_units[0].payments.captures[0];

        await payment.update({
            status:
                captureDetails.status === 'COMPLETED' ? 'completed' : 'pending',
            transactionId: captureDetails.id,
            transactionTime: new Date(),
            metadata: {
                ...payment.metadata,
                captureResponse: captureResponse,
                captureId: captureDetails.id,
                captureStatus: captureDetails.status,
                captureTime: new Date().toISOString()
            }
        });

        if (captureDetails.status === 'COMPLETED') {
            await this.updateInvoicePaymentStatus(payment.invoiceId);
        }

        return {
            paymentId: payment.id,
            status: payment.status,
            captureId: captureDetails.id,
            captureStatus: captureDetails.status
        };
    }
     async verifyOrder(orderId: string) {
        const payment = await this.paymentModel.findOne({
            where: {
                transactionId: orderId
            }
        });

        if (!payment) {
            throw new NotFoundException('Payment not found for Order ID');
        }

        // Reuse logic from capturePayment
        return this.capturePayment(payment.clientId, payment.id);
    }

    /**
     * UPDATED: Use the new getMerchantAccessToken method
     */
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

        const paypalPaymentMethod = await this.paymentMethodModel.findOne({
            where: { code: 'paypal-1' }
        });

        if (!paypalPaymentMethod) {
            throw new NotFoundException('PayPal payment method not found');
        }

        // Get the specific account used for this payment
        const accountId = payment.metadata?.accountId;
        const clientPaymentMethod = await this.clientPaymentMethodModel.findOne({
            where: accountId ? { id: accountId, userId } : { userId, paymentMethodId: paypalPaymentMethod.id },
            include: [{ model: this.paymentMethodModel, as: 'paymentMethod' }]
        });

        if (
            !clientPaymentMethod ||
            clientPaymentMethod.paymentMethod.code !== 'paypal-1'
        ) {
            throw new NotFoundException(
                'PayPal payment method not found for this user or not configured.'
            );
        }

        // Extract projectId
        const projectId = clientPaymentMethod.projectId;

        // Use the new getMerchantAccessToken method
        const subscriberAccessToken = await this.getMerchantAccessToken(
            userId,
            projectId,
            paypalPaymentMethod.id
        );

        const orderId = payment.transactionId;
        if (!orderId) {
            throw new BadRequestException('No order ID found for this payment');
        }

        const orderDetails = await this.paypalClient.getOrderDetails(
            orderId,
            subscriberAccessToken
        );

        const paymentUpdateData: any = {
            metadata: {
                ...payment.metadata,
                statusCheckResponse: orderDetails,
                statusCheckTime: new Date().toISOString()
            }
        };

        if (orderDetails.status === 'COMPLETED') {
            const captureDetails =
                orderDetails.purchase_units[0].payments?.captures?.[0];
            if (captureDetails) {
                Object.assign(paymentUpdateData, {
                    status: 'completed',
                    transactionId: captureDetails.id,
                    transactionTime: new Date()
                });
            }
        } else if (
            orderDetails.status === 'VOIDED' ||
            orderDetails.status === 'EXPIRED'
        ) {
            Object.assign(paymentUpdateData, {
                status: 'failed'
            });
        }
        await payment.update(paymentUpdateData);

        if (paymentUpdateData.status === 'completed') {
            await this.updateInvoicePaymentStatus(payment.invoiceId);
        }

        return {
            paymentId: payment.id,
            status: payment.status,
            orderStatus: orderDetails.status
        };
    }

    /**
 * Also add this method to your PaypalService to expose it
 */
async verifyPartnerAccount() {
    try {
        const partnerInfo = await this.paypalClient['verifyPartnerInfo']();
        
        console.log('📊 Partner Account Info:');
        console.log('   Payer ID:', partnerInfo.payer_id);
        console.log('   User ID:', partnerInfo.user_id);
        console.log('   Email:', partnerInfo.email);
        console.log('   Account Type:', partnerInfo.account_type);
        console.log('   Verified:', partnerInfo.verified_account);
        
        // Compare with what you have in .env
        const envPartnerId = process.env.PAYPAL_PARTNER_MERCHANT_ID;
        console.log('');
        console.log('🔍 Comparison:');
        console.log('   .env PAYPAL_PARTNER_MERCHANT_ID:', envPartnerId);
        console.log('   Actual Payer ID from API:', partnerInfo.payer_id);
        console.log('   Match:', envPartnerId === partnerInfo.payer_id ? '✅ YES' : '❌ NO');
        
        return partnerInfo;
    } catch (error) {
        console.error('Error verifying partner account:', error);
        throw error;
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
}