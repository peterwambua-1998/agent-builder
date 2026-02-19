import {
    Controller,
    Post,
    Get,
    Param,
    Body,
    HttpCode,
    HttpStatus,
    Inject,
    UseGuards,
    BadRequestException,
    Logger,
    Req,
    Headers,
    Query,
    Delete,
    Put,
    Res,
    Redirect
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { firstValueFrom, catchError, of } from 'rxjs';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { UserId } from './decorators/user.decorator';
import { SetupMpesaDto, InitiateSTKPushDto } from '@app/common/dto/mpesa.dto';
import type { Request } from 'express';
import { SetupStripeDto } from 'apps/payments/src/stripe/dto/setup-stripe.dto';
import { InitiateStripePaymentDto } from 'apps/payments/src/stripe/dto/initiate-payment.dto';
import { SetupPaypalDto } from 'apps/payments/src/paypal/dto/setup-paypal.dto';
import { InitiatePaypalPaymentDto } from 'apps/payments/src/paypal/dto/initiate-payment.dto';
import { SetupPaystackDto } from 'apps/payments/src/paystack/dto/setup-paystack.dto';
import { InitiatePaystackPaymentDto } from 'apps/payments/src/paystack/dto/initiate-payment.dto';

interface RawBodyRequest extends Request {
    rawBody: Buffer;
}

@Controller('payments')
export class PaymentsGatewayController {
    private readonly logger = new Logger(PaymentsGatewayController.name);

    constructor(
        @Inject('PAYMENTS_SERVICE') private paymentsClient: ClientProxy,
        private eventEmitter: EventEmitter2
    ) { }

    @Post('manual/:orderId')
    @UseGuards(JwtAuthGuard)
    async manualPayament(
        @UserId() userId: string,
        @Param('orderId') orderId: string,
        @Body() paymentData: any
    ) {
        console.log('orderId', orderId);

        return await firstValueFrom(
            this.paymentsClient.send('payments.manual', {
                orderId,
                ...paymentData
            })
        );
    }

    @Post('mpesa/setup/:projectId')
    @UseGuards(JwtAuthGuard)
    async setupMpesa(
        @UserId() userId: string,
        @Param('projectId') projectId: string,
        @Body() setupMpesaDto: SetupMpesaDto
    ) {
        // Validate required fields
        if (
            !setupMpesaDto.shortcode ||
            !setupMpesaDto.consumerKey ||
            !setupMpesaDto.consumerSecret
        ) {
            throw new BadRequestException(
                'Missing required fields: shortcode, consumerKey, and consumerSecret are required'
            );
        }

        // For STK Push, passkey is required
        if (setupMpesaDto.businessType !== 'till' && !setupMpesaDto.passkey) {
            throw new BadRequestException(
                'Missing required field: passkey is required for STK Push with PayBill'
            );
        }

        console.log('setupMpesaDto', setupMpesaDto);

        try {
            return await firstValueFrom(
                this.paymentsClient.send('mpesa.setup', {
                    userId,
                    projectId,
                    setupMpesaDto
                })
            );
        } catch (error) {
            this.logger.error('Error setting up M-Pesa:', error);
            throw error;
        }
    }
    @Get('paystack/config/:projectId')
    @UseGuards(JwtAuthGuard)
    async getPaystackConfig(
        @UserId() userId: string,
        @Param('projectId') projectId: string
    ) {
        try {
            return await firstValueFrom(
                this.paymentsClient.send('paystack.getConfig', {
                    userId,
                    projectId
                })
            );
        } catch (error) {
            this.logger.error('Error getting Paystack config:', error);
            throw error;
        }
    }

    @Get('mpesa/config/:projectId')
    @UseGuards(JwtAuthGuard)
    async getMpesaConfig(
        @UserId() userId: string,
        @Param('projectId') projectId: string
    ) {
        try {
            return await firstValueFrom(
                this.paymentsClient.send('mpesa.getConfig', {
                    userId,
                    projectId
                })
            );
        } catch (error) {
            this.logger.error('Error getting M-Pesa config:', error);
            throw error;
        }
    }

    @Post('mpesa/stk-push/:projectId')
    @UseGuards(JwtAuthGuard)
    async initiateSTKPush(
        @UserId() userId: string,
        @Param('projectId') projectId: string,
        @Body() initiateSTKPushDto: InitiateSTKPushDto
    ) {
        // Validate required fields
        if (
            !initiateSTKPushDto.amount ||
            !initiateSTKPushDto.phoneNumber ||
            !initiateSTKPushDto.invoiceId
        ) {
            throw new BadRequestException(
                'Missing required fields: amount, phoneNumber, and invoiceId are required'
            );
        }

        // Validate amount is a positive number
        if (
            isNaN(initiateSTKPushDto.amount) ||
            initiateSTKPushDto.amount <= 0
        ) {
            throw new BadRequestException('Amount must be a positive number');
        }

        try {
            // Log the STK Push request
            this.logger.log('STK Push request initiated:', {
                userId,
                projectId,
                amount: initiateSTKPushDto.amount,
                phoneNumber: initiateSTKPushDto.phoneNumber,
                invoiceId: initiateSTKPushDto.invoiceId,
                timestamp: new Date().toISOString()
            });

            return await firstValueFrom(
                this.paymentsClient.send('mpesa.initiateSTKPush', {
                    userId,
                    projectId,
                    initiateSTKPushDto
                })
            );
        } catch (error) {
            this.logger.error('Error initiating STK Push:', error);
            throw error;
        }
    }

    @Post('mpesa/stk-callback/:userId/:paymentId')
    @HttpCode(HttpStatus.OK)
    async handleStkCallback(
        @Param('userId') userId: string,
        @Param('paymentId') paymentId: string,
        @Body() callbackData: any
    ) {
        // Log M-Pesa callback for auditing
        this.logger.log('M-Pesa STK callback received:', {
            userId,
            paymentId,
            endpoint: '/mpesa/stk-callback',
            timestamp: new Date().toISOString(),
            callbackData
        });

        try {
            const result = await firstValueFrom(
                this.paymentsClient.send('mpesa.handleStkCallback', {
                    userId,
                    paymentId,
                    callbackData
                })
            );

            // Emit event for WebSocket
            const resultCode = callbackData?.Body?.stkCallback?.ResultCode;
            let status = 'pending';
            if (resultCode === 0) {
                status = 'completed';
            } else if (resultCode !== undefined) {
                status = 'failed';
            }

            if (status !== 'pending') {
                this.logger.log(`Emitting payment status update: ${status} for payment ${paymentId}`);
                this.eventEmitter.emit('payment.status.update', {
                    paymentId,
                    status,
                    data: callbackData
                });
            }

            return result;
        } catch (error) {
            this.logger.error('Error handling STK callback:', error);
            throw error;
        }
    }

    @Get('mpesa/stk-status/:paymentId')
    @UseGuards(JwtAuthGuard)
    async checkStkStatus(
        @UserId() userId: string,
        @Param('paymentId') paymentId: string
    ) {
        try {
            return await firstValueFrom(
                this.paymentsClient.send('mpesa.checkStkStatus', {
                    userId,
                    paymentId
                })
            );
        } catch (error) {
            this.logger.error('Error checking STK status:', error);
            throw error;
        }
    }

    // Additional validation and confirmation callback endpoints for C2B (if needed in future)
    @Post('mpesa/validation/:userId')
    @HttpCode(HttpStatus.OK)
    async validationCallback(
        @Param('userId') userId: string,
        @Body() validationData: any
    ) {
        // Log M-Pesa validation callback
        this.logger.log('M-Pesa validation callback received:', {
            userId,
            endpoint: '/mpesa/validation',
            timestamp: new Date().toISOString(),
            validationData
        });

        // For now, just return success - can be extended for actual validation logic
        return {
            ResultCode: 0,
            ResultDesc: 'Accepted'
        };
    }

    @Post('mpesa/confirmation/:userId')
    @HttpCode(HttpStatus.OK)
    async confirmationCallback(
        @Param('userId') userId: string,
        @Body() confirmationData: any
    ) {
        // Log M-Pesa confirmation callback
        this.logger.log('M-Pesa confirmation callback received:', {
            userId,
            endpoint: '/mpesa/confirmation',
            timestamp: new Date().toISOString(),
            confirmationData
        });

        // For now, just return success - can be extended for actual confirmation logic
        return {
            ResultCode: 0,
            ResultDesc: 'Accepted'
        };
    }

    @Put('mpesa/config/:projectId/:accountId')
    @UseGuards(JwtAuthGuard)
    async updateMpesaConfig(
        @Param('projectId') projectId: string,
        @Param('accountId') accountId: string,
        @Body() setupMpesaDto: any,
        @UserId() userId: string
    ) {
        return firstValueFrom(
            this.paymentsClient.send('mpesa.updateConfig', {
                userId,
                projectId,
                accountId,
                setupMpesaDto
            })
        );
    }

    @Delete('mpesa/config/:projectId/:accountId')
    @UseGuards(JwtAuthGuard)  // Add this decorator
    async deleteMpesaConfig(
        @Param('projectId') projectId: string,
        @Param('accountId') accountId: string,
        @UserId() userId: string
    ) {
        return firstValueFrom(
            this.paymentsClient.send('mpesa.deleteConfig', {
                userId,
                projectId,
                accountId
            })
        );
    }

    //stripe

    @Post('stripe/setup/:projectId')
    @UseGuards(JwtAuthGuard)
    async setupStripe(
        @UserId() userId: string,
        @Param('projectId') projectId: string,
        @Body() setupStripeDto: SetupStripeDto
    ) {
        this.logger.log('=== Stripe Setup Request Started ===');
        this.logger.debug(
            'Request details:',
            JSON.stringify(
                {
                    userId,
                    projectId,
                    timestamp: new Date().toISOString(),
                    requestBody: {
                        ...setupStripeDto,
                        secretKey: setupStripeDto.secretKey
                            ? '[REDACTED]'
                            : 'MISSING',
                        publishableKey: setupStripeDto.publishableKey
                            ? setupStripeDto.publishableKey.substring(0, 10) +
                            '...'
                            : 'MISSING'
                    }
                },
                null,
                2
            )
        );

        // Validate required fields explicitly
        const missingFields = [];
        // if (!setupStripeDto.publishableKey) missingFields.push('publishableKey');
        // if (!setupStripeDto.secretKey) missingFields.push('secretKey');

        if (missingFields.length > 0) {
            this.logger.error(
                '❌ Validation failed - Missing required fields:',
                JSON.stringify(
                    {
                        userId,
                        projectId,
                        missingFields,
                        receivedFields: Object.keys(setupStripeDto),
                        bodyContent: setupStripeDto
                    },
                    null,
                    2
                )
            );

            throw new BadRequestException({
                message: `Missing required fields: ${missingFields.join(', ')}`,
                error: 'Bad Request',
                statusCode: 400,
                missingFields
            });
        }

        // Validate field types
        if (typeof setupStripeDto.publishableKey !== 'string') {
            this.logger.error(
                '❌ publishableKey is not a string:',
                JSON.stringify(
                    {
                        userId,
                        projectId,
                        publishableKeyType:
                            typeof setupStripeDto.publishableKey,
                        publishableKeyValue: setupStripeDto.publishableKey
                    },
                    null,
                    2
                )
            );
            throw new BadRequestException('publishableKey must be a string');
        }

        if (typeof setupStripeDto.secretKey !== 'string') {
            this.logger.error(
                '❌ secretKey is not a string:',
                JSON.stringify(
                    {
                        userId,
                        projectId,
                        secretKeyType: typeof setupStripeDto.secretKey
                    },
                    null,
                    2
                )
            );
            throw new BadRequestException('secretKey must be a string');
        }

        try {
            this.logger.log(
                '✅ Validation passed, sending to payments service...'
            );
            this.logger.debug(
                'Payload being sent:',
                JSON.stringify(
                    {
                        userId,
                        projectId,
                        setupStripeDto: {
                            publishableKey:
                                setupStripeDto.publishableKey.substring(0, 10) +
                                '...',
                            secretKey: '[REDACTED]',
                            webhookSecret: setupStripeDto.webhookSecret
                                ? '[PROVIDED]'
                                : '[NOT_PROVIDED]',
                            accountType: setupStripeDto.accountType,
                            environment: setupStripeDto.environment,
                            accountName: setupStripeDto.accountName,
                            isDefault: setupStripeDto.isDefault
                        }
                    },
                    null,
                    2
                )
            );

            const result = await firstValueFrom(
                this.paymentsClient.send('stripe.setup', {
                    userId,
                    projectId,
                    setupStripeDto
                })
            );

            this.logger.log(
                '✅ Stripe setup completed successfully:',
                JSON.stringify(
                    {
                        userId,
                        projectId,
                        hasResult: !!result,
                        resultKeys: result ? Object.keys(result) : []
                    },
                    null,
                    2
                )
            );
            this.logger.log('=== Stripe Setup Request Completed ===');

            return result;
        } catch (error) {
            this.logger.error(
                '❌ Error in Stripe setup:',
                JSON.stringify(
                    {
                        userId,
                        projectId,
                        errorMessage: error.message,
                        errorName: error.name,
                        errorStack: error.stack,
                        setupStripeDto: {
                            hasPublishableKey: !!setupStripeDto.publishableKey,
                            hasSecretKey: !!setupStripeDto.secretKey,
                            publishableKeyLength:
                                setupStripeDto.publishableKey?.length,
                            secretKeyLength: setupStripeDto.secretKey?.length,
                            receivedFields: Object.keys(setupStripeDto)
                        }
                    },
                    null,
                    2
                )
            );
            this.logger.log('=== Stripe Setup Request Failed ===');
            throw error;
        }
    }
    @Get('stripe/config/:projectId')
    @UseGuards(JwtAuthGuard)
    async getStripeConfig(
        @UserId() userId: string,
        @Param('projectId') projectId: string
    ) {
        try {
            return await firstValueFrom(
                this.paymentsClient.send('stripe.getConfig', {
                    userId,
                    projectId
                })
            );
        } catch (error) {
            this.logger.error('Error getting Stripe config:', error);
            throw error;
        }
    }

    @Post('stripe/initiate-payment/:projectId')
    @UseGuards(JwtAuthGuard)
    async initiateStripePayment(
        @UserId() userId: string,
        @Param('projectId') projectId: string,
        @Body() initiatePaymentDto: InitiateStripePaymentDto
    ) {
        if (
            !initiatePaymentDto.amount ||
            !initiatePaymentDto.currency ||
            !initiatePaymentDto.invoiceId
        ) {
            throw new BadRequestException(
                'Missing required fields: amount, currency, and invoiceId are required'
            );
        }
        if (
            isNaN(initiatePaymentDto.amount) ||
            initiatePaymentDto.amount <= 0
        ) {
            throw new BadRequestException('Amount must be a positive number');
        }
        try {
            this.logger.log('Stripe payment initiation request:', {
                userId,
                projectId,
                amount: initiatePaymentDto.amount,
                currency: initiatePaymentDto.currency,
                invoiceId: initiatePaymentDto.invoiceId
            });
            return await firstValueFrom(
                this.paymentsClient.send('stripe.initiatePayment', {
                    userId,
                    projectId,
                    initiatePaymentDto
                })
            );
        } catch (error) {
            this.logger.error('Error initiating Stripe payment:', error);
            throw error;
        }
    }

    @Post('stripe/webhook')
    @HttpCode(HttpStatus.OK)
    async handleStripeWebhook(
        @Headers('stripe-signature') signature: string,
        @Req() req: RawBodyRequest
    ) {
        if (!signature) {
            throw new BadRequestException('Missing Stripe-Signature header');
        }

        // CRITICAL: Use rawBody (Buffer) for Stripe verification
        const rawBody = req.rawBody;

        console.log('raw body')

        this.logger.log('Stripe webhook received (global endpoint)', {
            endpoint: '/stripe/webhook',
            timestamp: new Date().toISOString()
        });

        try {
            const result = await firstValueFrom(
                this.paymentsClient.send('stripe.handleWebhook', {
                    signature,
                    // Convert Buffer to base64 string for transport
                    rawBody: rawBody.toString('base64'),
                })
            );

            if (result && result.paymentId && result.status) {
                this.logger.log(`Emitting payment status update for Stripe: ${result.status} for payment ${result.paymentId}`);
                this.eventEmitter.emit('payment.status.update', {
                    paymentId: result.paymentId,
                    status: result.status,
                    data: result.data
                });
            }

            return result;
        } catch (error) {
            this.logger.error('Error handling Stripe webhook:', error);
            throw error;
        }
    }

    @Get('stripe/status/:paymentId')
    @UseGuards(JwtAuthGuard)
    async checkStripePaymentStatus(
        @UserId() userId: string,
        @Param('paymentId') paymentId: string
    ) {
        try {
            return await firstValueFrom(
                this.paymentsClient.send('stripe.checkPaymentStatus', {
                    userId,
                    paymentId
                })
            );
        } catch (error) {
            this.logger.error('Error checking Stripe status:', error);
            throw error;
        }
    }

    @Put('stripe/config/:projectId/:accountId')
    @UseGuards(JwtAuthGuard)
    async updateStripeConfig(
        @UserId() userId: string,
        @Param('projectId') projectId: string,
        @Param('accountId') accountId: string,
        @Body() setupStripeDto: SetupStripeDto
    ) {
        this.logger.log('=== Stripe Update Request Started ===');
        this.logger.debug(
            'Request details:',
            JSON.stringify(
                {
                    userId,
                    projectId,
                    accountId,
                    timestamp: new Date().toISOString(),
                    requestBody: {
                        ...setupStripeDto,
                        secretKey: setupStripeDto.secretKey ? '[REDACTED]' : 'NOT_PROVIDED',
                        publishableKey: setupStripeDto.publishableKey
                            ? setupStripeDto.publishableKey.substring(0, 10) + '...'
                            : 'MISSING'
                    }
                },
                null,
                2
            )
        );

        // Validate required fields
        if (!setupStripeDto.publishableKey) {
            throw new BadRequestException('Missing required field: publishableKey is required');
        }

        try {
            this.logger.log('✅ Validation passed, sending to payments service...');

            const result = await firstValueFrom(
                this.paymentsClient.send('stripe.updateConfig', {
                    userId,
                    projectId,
                    accountId,
                    setupStripeDto
                })
            );

            this.logger.log('✅ Stripe update completed successfully');
            this.logger.log('=== Stripe Update Request Completed ===');

            return result;
        } catch (error) {
            this.logger.error('❌ Error updating Stripe config:', error);
            this.logger.log('=== Stripe Update Request Failed ===');
            throw error;
        }
    }

    @Delete('stripe/config/:projectId/:accountId')
    @UseGuards(JwtAuthGuard)
    async deleteStripeConfig(
        @UserId() userId: string,
        @Param('projectId') projectId: string,
        @Param('accountId') accountId: string
    ) {
        try {
            this.logger.log('Deleting Stripe config:', {
                userId,
                projectId,
                accountId,
                timestamp: new Date().toISOString()
            });

            return await firstValueFrom(
                this.paymentsClient.send('stripe.deleteConfig', {
                    userId,
                    projectId,
                    accountId
                })
            );
        } catch (error) {
            this.logger.error('Error deleting Stripe config:', error);
            throw error;
        }
    }


    // PayPal Endpoints
    @Post('paypal/onboard/:projectId')
    @UseGuards(JwtAuthGuard)
    async startPaypalOnboarding(
        @UserId() userId: string,
        @Param('projectId') projectId: string
    ) {
        try {

            const API_URL = process.env.SERVER_URL || 'http://localhost:3000';

            // PayPal redirects to BACKEND callback
            const returnUrl = `${API_URL}/payments/paypal/callback`;

            this.logger.log(
                `Initiating PayPal onboarding for user ${userId} in project ${projectId}`
            );

            this.logger.log(`Return URL being sent to PayPal: ${returnUrl}`);

            return await firstValueFrom(
                this.paymentsClient.send('paypal.startPaypalOnboarding', {
                    userId,
                    projectId,
                    returnUrl
                })
            );

        } catch (error) {

            this.logger.error('Error starting PayPal onboarding:', error);
            throw error;

        }
    }


    /**
     * Handles the redirect from PayPal after user consent.
     * Exchanges the authorization code for tokens and saves the configuration.
     */


    @Get('paypal/callback')
    @Redirect()
    async handlePaypalCallback(@Query() query: any) {

        console.log(' PayPal callback received!');
        console.log('Query params:', query);

        const BASE_FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

        // PayPal sends tracking id = userId:projectId
        const merchantTrackingId = query.merchantId;

        const merchantIdInPayPal = query.merchantIdInPayPal;

        if (!merchantTrackingId || !merchantIdInPayPal) {
            console.error('❌ Missing merchant tracking or PayPal merchant id');

            return {
                url: `${BASE_FRONTEND_URL}/integrations?status=error&message=Missing PayPal data`,
                statusCode: 302,
            };
        }

        const projectId = merchantTrackingId.split(':')[1];

        console.log('Calling payments microservice...');
        console.log({
            merchantTrackingId,
            merchantIdInPayPal,
        });

        try {

            const result = await firstValueFrom(
                this.paymentsClient.send('paypal.handlePaypalCallback', {
                    merchantTrackingId,
                    merchantIdInPayPal,
                })
            );

            console.log('MICROSERVICE RESPONSE:', result);

            return {
                url: `${BASE_FRONTEND_URL}/project/${projectId}/integrations?status=success&accountId=${result.data.id}`,
                statusCode: 302,
            };

        } catch (err: any) {

            console.error('❌ Microservice failed:', err);

            const msg = encodeURIComponent(err.message || 'PayPal onboarding failed');

            return {
                url: `${BASE_FRONTEND_URL}/project/${projectId}/integrations?status=error&message=${msg}`,
                statusCode: 302,
            };
        }
    }




    /**
     * Endpoint to update general PayPal configuration (e.g., account name, default status).
     * This is for updating metadata, not for initial connection.
     */
    @Post('paypal/setup/:projectId')
    @UseGuards(JwtAuthGuard)
    async setupPaypal(
        @UserId() userId: string,
        @Param('projectId') projectId: string,
        @Body() setupPaypalDto: SetupPaypalDto
    ) {
        try {
            return await firstValueFrom(
                this.paymentsClient.send('paypal.setup', {
                    userId,
                    projectId,
                    setupPaypalDto
                })
            );
        } catch (error) {
            this.logger.error('Error setting up PayPal:', error);
            throw error;
        }
    }

    @Get('paypal/config/:projectId')
    @UseGuards(JwtAuthGuard)
    async getPaypalConfig(
        @UserId() userId: string,
        @Param('projectId') projectId: string
    ) {
        try {
            return await firstValueFrom(
                this.paymentsClient.send('paypal.getConfig', {
                    userId,
                    projectId
                })
            );
        } catch (error) {
            this.logger.error('Error getting PayPal config:', error);
            throw error;
        }
    }

    @Get('paypal/configs/:projectId')
    @UseGuards(JwtAuthGuard)
    async getPaypalConfigs(
        @UserId() userId: string,
        @Param('projectId') projectId: string
    ) {
        try {
            return await firstValueFrom(
                this.paymentsClient.send('paypal.getConfigs', {
                    userId,
                    projectId
                })
            );
        } catch (error) {
            this.logger.error('Error getting PayPal configs:', error);
            throw error;
        }
    }

    @Post('paypal/initiate-payment/:projectId')
    @UseGuards(JwtAuthGuard)
    async initiatePaypalPayment(
        @UserId() userId: string,
        @Param('projectId') projectId: string,
        @Body() initiatePaymentDto: InitiatePaypalPaymentDto
    ) {
        if (
            !initiatePaymentDto.amount ||
            !initiatePaymentDto.currency ||
            !initiatePaymentDto.invoiceId
        ) {
            throw new BadRequestException(
                'Missing required fields: amount, currency, and invoiceId are required'
            );
        }
        if (
            isNaN(initiatePaymentDto.amount) ||
            initiatePaymentDto.amount <= 0
        ) {
            throw new BadRequestException('Amount must be a positive number');
        }
        try {
            this.logger.log('PayPal payment initiation request:', {
                userId,
                projectId,
                amount: initiatePaymentDto.amount,
                currency: initiatePaymentDto.currency,
                invoiceId: initiatePaymentDto.invoiceId
            });
            return await firstValueFrom(
                this.paymentsClient.send('paypal.initiatePayment', {
                    userId,
                    projectId,
                    initiatePaymentDto
                })
            );
        } catch (error) {
            this.logger.error('Error initiating PayPal payment:', error);
            throw error;
        }
    }

    @Post('paypal/webhook/:userId/:paymentId')
    @HttpCode(HttpStatus.OK)
    async handlePaypalWebhook(
        @Param('userId') userId: string,
        @Param('paymentId') paymentId: string,
        @Headers() headers: any,
        @Req() req: RawBodyRequest
    ) {
        const rawBody = req.rawBody.toString();
        this.logger.log('PayPal webhook received:', {
            userId,
            paymentId,
            endpoint: '/paypal/webhook',
            timestamp: new Date().toISOString()
        });
        try {
            return await firstValueFrom(
                this.paymentsClient.send('paypal.handleWebhook', {
                    userId,
                    paymentId,
                    headers,
                    rawBody
                })
            );
        } catch (error) {
            this.logger.error('Error handling PayPal webhook:', error);
            throw error;
        }
    }

    @Post('paypal/capture/:paymentId')
    @UseGuards(JwtAuthGuard)
    @HttpCode(HttpStatus.OK)
    async capturePaypalPayment(
        @UserId() userId: string,
        @Param('paymentId') paymentId: string
    ) {
        try {
            this.logger.log('PayPal capture payment request:', {
                userId,
                paymentId,
                timestamp: new Date().toISOString()
            });
            return await firstValueFrom(
                this.paymentsClient.send('paypal.capturePayment', {
                    userId,
                    paymentId
                })
            );
        } catch (error) {
            this.logger.error('Error capturing PayPal payment:', error);
            throw error;
        }
    }

    @Get('paypal/status/:paymentId')
    @UseGuards(JwtAuthGuard)
    async checkPaypalPaymentStatus(
        @UserId() userId: string,
        @Param('paymentId') paymentId: string
    ) {
        try {
            return await firstValueFrom(
                this.paymentsClient.send('paypal.checkPaymentStatus', {
                    userId,
                    paymentId
                })
            );
        } catch (error) {
            this.logger.error('Error checking PayPal status:', error);
            throw error;
        }
    }

    @Put('paypal/config/:projectId/:accountId')
    @UseGuards(JwtAuthGuard)
    async updatePaypalConfig(
        @UserId() userId: string,
        @Param('projectId') projectId: string,
        @Param('accountId') accountId: string,
        @Body() setupPaypalDto: SetupPaypalDto
    ) {
        if (!setupPaypalDto.accountName) {
            throw new BadRequestException('Missing required field: accountName is required');
        }
        try {
            return await firstValueFrom(
                this.paymentsClient.send('paypal.updateConfig', {
                    userId,
                    projectId,
                    accountId,
                    setupPaypalDto
                })
            );
        } catch (error) {
            this.logger.error('Error updating PayPal config:', error);
            throw error;
        }
    }

    @Delete('paypal/config/:projectId/:accountId')
    @UseGuards(JwtAuthGuard)
    async deletePaypalConfig(
        @UserId() userId: string,
        @Param('projectId') projectId: string,
        @Param('accountId') accountId: string
    ) {
        try {
            return await firstValueFrom(
                this.paymentsClient.send('paypal.deleteConfig', {
                    userId,
                    projectId,
                    accountId
                })
            );
        } catch (error) {
            this.logger.error('Error deleting PayPal config:', error);
            throw error;
        }
    }

    // Paystack Endpoints
    @Post('paystack/setup/:projectId')
    @UseGuards(JwtAuthGuard)
    async setupPaystack(
        @UserId() userId: string,
        @Param('projectId') projectId: string,
        @Body() setupPaystackDto: SetupPaystackDto
    ) {
        if (!setupPaystackDto.publicKey || !setupPaystackDto.secretKey) {
            throw new BadRequestException(
                'Missing required fields: publicKey and secretKey are required'
            );
        }
        try {
            return await firstValueFrom(
                this.paymentsClient.send('paystack.setup', {
                    userId,
                    projectId,
                    setupPaystackDto
                })
            );
        } catch (error) {
            this.logger.error('Error setting up Paystack:', error);
            throw error;
        }
    }



    @Post('paystack/initiate-payment/:projectId')
    @UseGuards(JwtAuthGuard)
    async initiatePaystackPayment(
        @UserId() userId: string,
        @Param('projectId') projectId: string,
        @Body() initiatePaymentDto: InitiatePaystackPaymentDto
    ) {
        if (
            !initiatePaymentDto.amount ||
            !initiatePaymentDto.email ||
            !initiatePaymentDto.invoiceId
        ) {
            throw new BadRequestException(
                'Missing required fields: amount, email, and invoiceId are required'
            );
        }
        if (
            isNaN(initiatePaymentDto.amount) ||
            initiatePaymentDto.amount <= 0
        ) {
            throw new BadRequestException('Amount must be a positive number');
        }
        try {
            this.logger.log('Paystack payment initiation request:', {
                userId,
                projectId,
                amount: initiatePaymentDto.amount,
                email: initiatePaymentDto.email,
                invoiceId: initiatePaymentDto.invoiceId
            });
            return await firstValueFrom(
                this.paymentsClient.send('paystack.initiatePayment', {
                    userId,
                    projectId,
                    initiatePaymentDto
                })
            );
        } catch (error) {
            this.logger.error('Error initiating Paystack payment:', error);
            throw error;
        }
    }

    @Post('paystack/webhook/:userId/:paymentId')
    @HttpCode(HttpStatus.OK)
    async handlePaystackWebhook(
        @Param('userId') userId: string,
        @Param('paymentId') paymentId: string,
        @Headers('x-paystack-signature') signature: string,
        @Req() req: RawBodyRequest
    ) {
        if (!signature) {
            throw new BadRequestException(
                'Missing X-Paystack-Signature header'
            );
        }

        const rawBody = req.rawBody.toString();

        this.logger.log('Paystack webhook received:', {
            userId,
            paymentId,
            endpoint: '/paystack/webhook',
            timestamp: new Date().toISOString(),
            signature
        });

        try {
            return await firstValueFrom(
                this.paymentsClient.send('paystack.handleWebhook', {
                    userId,
                    paymentId,
                    signature,
                    rawBody
                })
            );
        } catch (error) {
            this.logger.error('Error handling Paystack webhook:', error);
            throw error;
        }
    }

    @Get('paystack/status/:paymentId')
    @UseGuards(JwtAuthGuard)
    async checkPaystackPaymentStatus(
        @UserId() userId: string,
        @Param('paymentId') paymentId: string
    ) {
        try {
            return await firstValueFrom(
                this.paymentsClient.send('paystack.checkPaymentStatus', {
                    userId,
                    paymentId
                })
            );
        } catch (error) {
            this.logger.error('Error checking Paystack status:', error);
            throw error;
        }
    }

    @Put('paystack/config/:projectId/:accountId')
    @UseGuards(JwtAuthGuard)
    async updatePaystackConfig(
        @UserId() userId: string,
        @Param('projectId') projectId: string,
        @Param('accountId') accountId: string,
        @Body() setupPaystackDto: SetupPaystackDto
    ) {
        if (!setupPaystackDto.publicKey) {
            throw new BadRequestException('Missing required field: publicKey is required');
        }
        try {
            return await firstValueFrom(
                this.paymentsClient.send('paystack.updateConfig', {
                    userId,
                    projectId,
                    accountId,
                    setupPaystackDto
                })
            );
        } catch (error) {
            this.logger.error('Error updating Paystack config:', error);
            throw error;
        }
    }


    @Delete('paystack/config/:projectId/:accountId')
    @UseGuards(JwtAuthGuard)
    async deletePaystackConfig(
        @UserId() userId: string,
        @Param('projectId') projectId: string,
        @Param('accountId') accountId: string
    ) {
        try {
            return await firstValueFrom(
                this.paymentsClient.send('paystack.deleteConfig', {
                    userId,
                    projectId,
                    accountId
                })
            );
        } catch (error) {
            this.logger.error('Error deleting Paystack config:', error);
            throw error;
        }
    }

    /**
     * Endpoint to check which payment providers are configured for a project.
     * Used by workflow checkout component to know which providers are available.
     */
    @Get('available-providers/:projectId')
    @UseGuards(JwtAuthGuard)
    async getAvailablePaymentProviders(
        @UserId() userId: string,
        @Param('projectId') projectId: string
    ) {
        try {
            this.logger.log('Checking available payment providers:', {
                userId,
                projectId,
                timestamp: new Date().toISOString()
            });

            const providers = ['mpesa', 'paypal', 'paystack', 'stripe'];

            // Check each provider's configuration in parallel
            const checks = await Promise.all(
                providers.map(async (provider) => {
                    try {
                        const configPattern = `${provider}.getConfig`;
                        const result = await firstValueFrom(
                            this.paymentsClient
                                .send(configPattern, { userId, projectId })
                                .pipe(
                                    // Don't throw on timeout, just return false
                                    catchError(() => of({ success: false }))
                                )
                        );

                        return {
                            provider,
                            configured: result?.success === true,
                            accountName: result?.data?.accountName,
                            environment:
                                result?.data?.additionalInfo?.environment ||
                                result?.data?.environment
                        };
                    } catch (error) {
                        this.logger.debug(
                            `Provider ${provider} check failed:`,
                            error.message
                        );
                        return {
                            provider,
                            configured: false
                        };
                    }
                })
            );

            const configured = checks.filter((check) => check.configured);

            this.logger.log('Available payment providers:', {
                projectId,
                total: configured.length,
                providers: configured.map((p) => p.provider)
            });

            return {
                success: true,
                data: {
                    providers: checks,
                    configuredCount: configured.length,
                    hasAnyProvider: configured.length > 0
                },
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            this.logger.error(
                'Error checking available payment providers:',
                error
            );
            throw error;
        }
    }

    /**
     * Checkout callback handler - unified endpoint for all payment provider callbacks
     * Routes to the appropriate provider's webhook handler based on the provider parameter
     */
    @Post('checkout/callback/:provider/:userId/:paymentId')
    @HttpCode(HttpStatus.OK)
    async handleCheckoutCallback(
        @Param('provider') provider: string,
        @Param('userId') userId: string,
        @Param('paymentId') paymentId: string,
        @Headers() headers: any,
        @Req() req: RawBodyRequest,
        @Body() body: any
    ) {
        this.logger.log('Checkout callback received:', {
            provider,
            userId,
            paymentId,
            timestamp: new Date().toISOString()
        });

        try {
            // Route to the appropriate provider's webhook handler
            switch (provider.toLowerCase()) {
                case 'mpesa':
                    return await firstValueFrom(
                        this.paymentsClient.send('mpesa.handleStkCallback', {
                            userId,
                            paymentId,
                            callbackData: body
                        })
                    );

                case 'stripe':
                    const stripeSignature = headers['stripe-signature'];
                    if (!stripeSignature) {
                        throw new BadRequestException(
                            'Missing Stripe-Signature header'
                        );
                    }
                    const stripeRawBody = req.rawBody.toString();
                    return await firstValueFrom(
                        this.paymentsClient.send('stripe.handleWebhook', {
                            userId,
                            paymentId,
                            signature: stripeSignature,
                            rawBody: stripeRawBody
                        })
                    );

                case 'paypal':
                    const paypalRawBody = req.rawBody.toString();
                    return await firstValueFrom(
                        this.paymentsClient.send('paypal.handleWebhook', {
                            userId,
                            paymentId,
                            headers,
                            rawBody: paypalRawBody
                        })
                    );

                case 'paystack':
                    const paystackSignature = headers['x-paystack-signature'];
                    if (!paystackSignature) {
                        throw new BadRequestException(
                            'Missing X-Paystack-Signature header'
                        );
                    }
                    const paystackRawBody = req.rawBody.toString();
                    return await firstValueFrom(
                        this.paymentsClient.send('paystack.handleWebhook', {
                            userId,
                            paymentId,
                            signature: paystackSignature,
                            rawBody: paystackRawBody
                        })
                    );

                default:
                    throw new BadRequestException(
                        `Unsupported payment provider: ${provider}`
                    );
            }
        } catch (error) {
            this.logger.error('Error handling checkout callback:', error);
            throw error;
        }
    }

    /**
     * Check checkout payment status - used by frontend to poll payment completion
     */
    @Get('checkout/status/:paymentId')
    @UseGuards(JwtAuthGuard)
    async checkCheckoutPaymentStatus(
        @UserId() userId: string,
        @Param('paymentId') paymentId: string,
        @Query('provider') provider?: string
    ) {
        try {
            this.logger.log('Checking checkout payment status:', {
                userId,
                paymentId,
                provider,
                timestamp: new Date().toISOString()
            });

            // If provider is specified, use provider-specific status check
            if (provider) {
                const statusPattern = `${provider.toLowerCase()}.checkPaymentStatus`;
                return await firstValueFrom(
                    this.paymentsClient.send(statusPattern, {
                        userId,
                        paymentId
                    })
                );
            }

            // Otherwise, try to determine provider from payment record
            // This would require a new message pattern in the payments service
            return await firstValueFrom(
                this.paymentsClient.send('payments.checkStatus', {
                    userId,
                    paymentId
                })
            );
        } catch (error) {
            this.logger.error('Error checking checkout payment status:', error);
            throw error;
        }
    }

    /**
     * Return URL handler for redirect-based payment flows (PayPal, Paystack)
     * This endpoint handles the user returning from the payment provider's site
     */
    @Get('checkout/return/:provider')
    async handleCheckoutReturn(
        @Param('provider') provider: string,
        @Query() queryParams: any
    ) {
        this.logger.log('Checkout return received:', {
            provider,
            queryParams,
            timestamp: new Date().toISOString()
        });

        try {
            // Extract common parameters
            const { paymentId, userId, status, token } =
                queryParams;

            // Build response with payment details
            const response: any = {
                success: true,
                provider,
                paymentId,
                status: status || 'pending',
                timestamp: new Date().toISOString()
            };

            // Add provider-specific data
            switch (provider.toLowerCase()) {
                case 'paypal':
                    response.token = token;
                    response.message = 'PayPal payment processed. Verifying...';
                    break;

                case 'paystack':
                    response.reference = queryParams.reference;
                    response.message =
                        'Paystack payment processed. Verifying...';
                    break;

                default:
                    response.message = 'Payment processed. Verifying...';
            }

            // Return response - frontend will poll for final status
            return response;
        } catch (error) {
            this.logger.error('Error handling checkout return:', error);
            throw error;
        }
    }

    /**
     * Specific handler for Stripe success return
     */
    @Get('stripe/success')
    async handleStripeSuccess(@Query() queryParams: any) {
        this.logger.log('Stripe success return received:', {
            queryParams,
            timestamp: new Date().toISOString()
        });

        const { session_id, invoiceId } = queryParams;

        try {
            // Verify the session with Stripe service
            const result = await firstValueFrom(
                this.paymentsClient.send('stripe.verifySession', {
                    sessionId: session_id
                })
            );

            return {
                success: true,
                provider: 'stripe',
                sessionId: session_id,
                invoiceId,
                status: result?.data?.status || 'unknown',
                paymentId: result?.data?.paymentId,
                message: 'Stripe payment processed. Verifying...',
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            this.logger.error('Error verifying Stripe session:', error);

            // Return partial success so frontend doesn't crash, but indicate verification failed
            // Frontend should probably poll if status is pending or error
            return {
                success: false,
                provider: 'stripe',
                sessionId: session_id,
                invoiceId,
                status: 'verification_failed',
                message: 'Stripe payment verification failed: ' + error.message,
                timestamp: new Date().toISOString()
            };
        }
    }

    @Get('paystack/success')
    async handlePaystackSuccess(@Query() queryParams: any) {
        this.logger.log('Paystack success return received:', {
            queryParams,
            timestamp: new Date().toISOString()
        });

        const { reference } = queryParams;

        try {
            // Verify the transaction with Paystack service
            const result = await firstValueFrom(
                this.paymentsClient.send('paystack.verifyReference', {
                    reference
                })
            );

            return {
                success: true,
                provider: 'paystack',
                reference,
                status: result?.data?.status || 'unknown',
                paymentId: result?.data?.paymentId,
                message: 'Paystack payment processed. Verifying...',
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            this.logger.error('Error verifying Paystack reference:', error);

            return {
                success: false,
                provider: 'paystack',
                reference,
                status: 'verification_failed',
                message: 'Paystack payment verification failed: ' + error.message,
                timestamp: new Date().toISOString()
            };
        }
    }

    @Get('paypal/success')
    async handlePaypalSuccess(@Query() queryParams: any) {
        this.logger.log('PayPal success return received:', {
            queryParams,
            timestamp: new Date().toISOString()
        });

        const { token } = queryParams;

        try {
            // Verify the order with PayPal service
            const result = await firstValueFrom(
                this.paymentsClient.send('paypal.verifyOrder', {
                    orderId: token
                })
            );

            return {
                success: true,
                provider: 'paypal',
                orderId: token,
                status: result?.data?.status || 'unknown',
                paymentId: result?.data?.paymentId,
                message: 'PayPal payment processed. Verifying...',
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            this.logger.error('Error verifying PayPal order:', error);

            return {
                success: false,
                provider: 'paypal',
                orderId: token,
                status: 'verification_failed',
                message: 'PayPal payment verification failed: ' + error.message,
                timestamp: new Date().toISOString()
            };
        }
    }

    /**
     * Cancel URL handler for redirect-based payment flows
     * Handles when user cancels payment on provider's site
     */
    @Get('checkout/cancel/:provider')
    async handleCheckoutCancel(
        @Param('provider') provider: string,
        @Query() queryParams: any
    ) {
        this.logger.log('Checkout cancellation received:', {
            provider,
            queryParams,
            timestamp: new Date().toISOString()
        });

        return {
            success: false,
            provider,
            status: 'cancelled',
            message: 'Payment was cancelled by user',
            paymentId: queryParams.paymentId,
            timestamp: new Date().toISOString()
        };
    }
}
