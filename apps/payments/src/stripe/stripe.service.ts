import {
	Injectable,
	NotFoundException,
	BadRequestException,
	Logger,
	InternalServerErrorException,
	Inject
} from '@nestjs/common';
import { Payment } from '../models/payment.model';
import { ClientPaymentMethod } from '../models/client-payment-method.model';
import { PaymentMethod } from '../models/payment-method.model';
import {
	SetupStripeDto,
	StripeAccountType,
	StripeEnvironment
} from './dto/setup-stripe.dto';
import { InitiateStripePaymentDto } from './dto/initiate-payment.dto';
import { StripeService as StripeUtil } from './stripe';
import { InjectModel } from '@nestjs/sequelize';
import { Op } from 'sequelize';
import { ClientProxy } from '@nestjs/microservices';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import sequelize from 'sequelize';

@Injectable()
export class StripeService {
	private readonly logger = new Logger(StripeService.name);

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
	) { }

	async setupStripe(
		userId: string,
		projectId: string,
		setupStripeDto: SetupStripeDto
	) {
		this.logger.log('=== Stripe Service Setup Started ===');

		const {
			publishableKey,
			secretKey,
			webhookSecret,
			accountType,
			environment,
			accountName,
			isDefault
		} = setupStripeDto;

		this.logger.debug(
			'Service received parameters:',
			JSON.stringify(
				{
					userId,
					projectId,
					hasPublishableKey: !!publishableKey,
					hasSecretKey: !!secretKey,
					hasWebhookSecret: !!webhookSecret,
					accountType,
					environment,
					accountName,
					isDefault
				},
				null,
				2
			)
		);

		try {
			const stripePaymentMethod = await this.paymentMethodModel.findOne({
				where: { code: 'stripe-1' }
			});

			if (!stripePaymentMethod) {
				this.logger.error(
					'❌ Stripe payment method not found in system'
				);
				throw new NotFoundException(
					'Stripe payment method not found in the system'
				);
			}

			this.logger.log(
				'✅ Found stripe payment method:',
				stripePaymentMethod.id
			);

			const additionalInfo = {
				publishableKey,
				secretKey,
				webhookSecret,
				accountType: accountType || StripeAccountType.STANDARD,
				environment: environment || StripeEnvironment.TEST
			};

			// Create new Stripe account (no longer checking for existing)
			const clientPaymentMethod = await this.clientPaymentMethodModel.create({
				projectId,
				userId,
				paymentMethodId: stripePaymentMethod.id,
				isDefault: isDefault === true,
				accountName: accountName || 'Stripe Integration',
				additionalInfo
			});

			this.logger.log(
				'✅ Created new client payment method:',
				clientPaymentMethod.id
			);

			// If this is set as default, update other Stripe accounts to not be default
			if (isDefault) {
				await this.clientPaymentMethodModel.update(
					{ isDefault: false },
					{
						where: {
							userId,
							projectId,
							paymentMethodId: stripePaymentMethod.id,
							id: { [Op.ne]: clientPaymentMethod.id }
						}
					}
				);
			}

			const result = {
				id: clientPaymentMethod.id,
				userId: clientPaymentMethod.userId,
				paymentMethodId: clientPaymentMethod.paymentMethodId,
				isDefault: clientPaymentMethod.isDefault,
				accountName: clientPaymentMethod.accountName,
				projectId,
				additionalInfo: {
					publishableKey:
						clientPaymentMethod.additionalInfo.publishableKey,
					accountType: clientPaymentMethod.additionalInfo.accountType,
					environment: clientPaymentMethod.additionalInfo.environment,
					hasSecretKey:
						!!clientPaymentMethod.additionalInfo.secretKey,
					hasWebhookSecret:
						!!clientPaymentMethod.additionalInfo.webhookSecret
				}
			};

			this.logger.log(
				'✅ Stripe service setup completed:',
				JSON.stringify(
					{
						clientPaymentMethodId: result.id,
						hasPublishableKey:
							!!result.additionalInfo.publishableKey,
						hasSecretKey: result.additionalInfo.hasSecretKey,
						hasWebhookSecret: result.additionalInfo.hasWebhookSecret
					},
					null,
					2
				)
			);
			this.logger.log('=== Stripe Service Setup Completed ===');

			return result;
		} catch (error) {
			this.logger.error(
				'❌ Error in setupStripe service:',
				JSON.stringify(
					{
						userId,
						projectId,
						error: error.message,
						errorStack: error.stack
					},
					null,
					2
				)
			);
			throw error;
		}
	}

	async updateStripeConfig(
		userId: string,
		projectId: string,
		accountId: string,
		setupStripeDto: SetupStripeDto
	) {
		const {
			publishableKey,
			secretKey,
			webhookSecret,
			accountType,
			environment,
			accountName,
			isDefault
		} = setupStripeDto;

		const stripePaymentMethod = await this.paymentMethodModel.findOne({
			where: { code: 'stripe-1' }
		});

		if (!stripePaymentMethod) {
			throw new NotFoundException(
				'Stripe payment method not found in the system'
			);
		}

		const clientPaymentMethod = await this.clientPaymentMethodModel.findOne({
			where: {
				id: accountId,
				userId,
				projectId,
				paymentMethodId: stripePaymentMethod.id
			}
		});

		if (!clientPaymentMethod) {
			throw new NotFoundException('Stripe account not found');
		}

		const additionalInfo = {
			publishableKey,
			...(secretKey && { secretKey }), // Only update secret key if provided
			...(webhookSecret !== undefined && { webhookSecret }), // Update webhook secret if provided
			accountType: accountType || clientPaymentMethod.additionalInfo?.accountType || StripeAccountType.STANDARD,
			environment: environment || clientPaymentMethod.additionalInfo?.environment || StripeEnvironment.TEST,
			...(clientPaymentMethod.additionalInfo || {})
		};

		await clientPaymentMethod.update({
			isDefault: isDefault === true,
			accountName: accountName || clientPaymentMethod.accountName,
			additionalInfo
		});

		// If this is set as default, update other Stripe accounts to not be default
		if (isDefault) {
			await this.clientPaymentMethodModel.update(
				{ isDefault: false },
				{
					where: {
						userId,
						projectId,
						paymentMethodId: stripePaymentMethod.id,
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
				publishableKey: clientPaymentMethod.additionalInfo.publishableKey,
				accountType: clientPaymentMethod.additionalInfo.accountType,
				environment: clientPaymentMethod.additionalInfo.environment,
				hasSecretKey: !!clientPaymentMethod.additionalInfo.secretKey,
				hasWebhookSecret: !!clientPaymentMethod.additionalInfo.webhookSecret
			}
		};
	}

	async getStripeConfigs(userId: string, projectId: string) {
		try {
			const stripePaymentMethod = await this.paymentMethodModel.findOne({
				where: { code: 'stripe-1' }
			});

			if (!stripePaymentMethod) {
				throw new NotFoundException(
					'Stripe payment method not found in system'
				);
			}

			const clientPaymentMethods = await this.clientPaymentMethodModel.findAll({
				where: {
					userId,
					paymentMethodId: stripePaymentMethod.id,
					projectId
				},
				order: [['createdAt', 'DESC']]
			});

			if (!clientPaymentMethods || clientPaymentMethods.length === 0) {
				throw new NotFoundException(
					'Stripe configurations not found for this user'
				);
			}

			return clientPaymentMethods.map(config => ({
				id: config.id,
				userId: config.userId,
				paymentMethodId: config.paymentMethodId,
				isDefault: config.isDefault,
				accountName: config.accountName,
				createdAt: config.createdAt,
				lastActive: config.updatedAt,
				additionalInfo: {
					publishableKey: config.additionalInfo?.publishableKey,
					accountType: config.additionalInfo?.accountType || 'standard',
					environment: config.additionalInfo?.environment || 'test',
					hasSecretKey: !!config.additionalInfo?.secretKey,
					hasWebhookSecret: !!config.additionalInfo?.webhookSecret
				}
			}));
		} catch (error) {
			console.log(error);
			throw error;
		}
	}

	async getStripeConfig(userId: string, projectId: string) {
		try {
			const stripePaymentMethod = await this.paymentMethodModel.findOne({
				where: { code: 'stripe-1' }
			});

			if (!stripePaymentMethod) {
				throw new NotFoundException(
					'Stripe payment method not found in system'
				);
			}

			// Get default account or first account
			const clientPaymentMethod = await this.clientPaymentMethodModel.findOne({
				where: {
					userId,
					paymentMethodId: stripePaymentMethod.id,
					projectId
				},
				order: [
					['isDefault', 'DESC'],
					['createdAt', 'DESC']
				]
			});

			if (!clientPaymentMethod) {
				throw new NotFoundException(
					'Stripe configuration not found for this user'
				);
			}

			return {
				id: clientPaymentMethod.id,
				userId: clientPaymentMethod.userId,
				paymentMethodId: clientPaymentMethod.paymentMethodId,
				isDefault: clientPaymentMethod.isDefault,
				accountName: clientPaymentMethod.accountName,
				additionalInfo: {
					publishableKey:
						clientPaymentMethod.additionalInfo?.publishableKey,
					accountType:
						clientPaymentMethod.additionalInfo?.accountType ||
						'standard',
					environment:
						clientPaymentMethod.additionalInfo?.environment ||
						'test',
					hasSecretKey:
						!!clientPaymentMethod.additionalInfo?.secretKey,
					hasWebhookSecret:
						!!clientPaymentMethod.additionalInfo?.webhookSecret
				}
			};
		} catch (error) {
			console.log(error);
			throw error;
		}
	}

	async deleteStripeConfig(
		userId: string,
		projectId: string,
		accountId: string
	) {
		const stripePaymentMethod = await this.paymentMethodModel.findOne({
			where: { code: 'stripe-1' }
		});

		if (!stripePaymentMethod) {
			throw new NotFoundException(
				'Stripe payment method not found in the system'
			);
		}

		const clientPaymentMethod = await this.clientPaymentMethodModel.findOne({
			where: {
				id: accountId,
				userId,
				projectId,
				paymentMethodId: stripePaymentMethod.id
			}
		});

		if (!clientPaymentMethod) {
			throw new NotFoundException('Stripe account not found');
		}

		await clientPaymentMethod.destroy();

		return {
			success: true,
			message: 'Stripe account deleted successfully'
		};
	}

	async initiatePayment(
		userId: string,
		projectId: string,
		initiatePaymentDto: any
	) {
		let {
			amount,
			currency,
			invoiceId,
			description,
			customer,
			successUrl,
			cancelUrl,
			metadata,
			accountId // Optional: to use a specific account
		} = initiatePaymentDto;

		if (!invoiceId && metadata && metadata.invoiceId) {
			invoiceId = metadata.invoiceId;
		}

		if (!invoiceId) {
			throw new BadRequestException('Invoice ID is required');
		}

		const stripePaymentMethod = await this.paymentMethodModel.findOne({
			where: { code: 'stripe-1' }
		});

		if (!stripePaymentMethod) {
			throw new NotFoundException('Stripe payment method not found');
		}

		let clientPaymentMethod;

		if (accountId) {
			// Use specific account if provided
			clientPaymentMethod = await this.clientPaymentMethodModel.findOne({
				where: {
					id: accountId,
					userId,
					projectId,
					paymentMethodId: stripePaymentMethod.id
				}
			});
		} else {
			// Use default account or first account
			clientPaymentMethod = await this.clientPaymentMethodModel.findOne({
				where: {
					userId,
					projectId,
					paymentMethodId: stripePaymentMethod.id
				},
				order: [
					['isDefault', 'DESC'],
					['createdAt', 'DESC']
				]
			});
		}

		if (!clientPaymentMethod) {
			throw new NotFoundException(
				'Stripe payment method not found for this user'
			);
		}

		const stripeConfig = clientPaymentMethod.additionalInfo || {};
		if (!stripeConfig.publishableKey || !stripeConfig.secretKey) {
			throw new BadRequestException(
				'Incomplete Stripe configuration. Please provide publishable key and secret key.'
			);
		}

		const stripeService = new StripeUtil({
			publishableKey: stripeConfig.publishableKey,
			secretKey: stripeConfig.secretKey,
			webhookSecret: stripeConfig.webhookSecret,
			environment: stripeConfig.environment || 'test',
			accountType: stripeConfig.accountType || 'standard'
		});

		const paymentReference = `INV-${invoiceId}-${Date.now().toString().slice(-6)}`;

		const payment = await this.paymentModel.create({
			invoiceId: invoiceId,
			clientId: userId,
			paymentMethodId: clientPaymentMethod.paymentMethodId,
			amount: Number(amount),
			status: 'pending',
			referenceNumber: paymentReference,
			metadata: {
				requestType: 'stripe_payment_intent',
				initiatedAt: new Date().toISOString(),
				accountId: clientPaymentMethod.id
			}
		});

		// Use Payment Intent instead of Checkout Session
		const paymentIntent = await stripeService.createPaymentIntent({
			amount,
			currency,
			invoiceId,
			description: description || `Payment for Invoice ${invoiceId}`,
			referenceNumber: paymentReference,
			customer
		});

		await payment.update({
			transactionId: paymentIntent.id,
			metadata: {
				...payment.metadata,
				paymentIntentId: paymentIntent.id,
				clientSecret: paymentIntent.client_secret
			}
		});

		console.log('service intent==', paymentIntent);

		return {
			success: true,
			paymentId: payment.id,
			clientSecret: paymentIntent.client_secret,
			key: stripeConfig.publishableKey, // Return publishable key for frontend
			paymentIntentId: paymentIntent.id,
			message: 'Payment intent created successfully'
		};
	}

	async handleWebhook(
		signature: string,
		rawBody: Buffer, // Changed to Buffer
	) {
		this.logger.log('Stripe webhook received (global endpoint)');

		// Parse the raw body to get event data for database lookup
		let eventData: any;
		try {
			eventData = JSON.parse(rawBody.toString('utf8'));
		} catch (e) {
			this.logger.error('Failed to parse webhook body as JSON');
			return;
		}

		const stripeObjectId = eventData.data?.object?.id;
		if (!stripeObjectId) {
			this.logger.error('No object ID found in Stripe webhook payload');
			return;
		}

		// Find the payment record by transactionId (PaymentIntent ID)
		const payment = await this.paymentModel.findOne({
			where: { transactionId: stripeObjectId }
		});

		if (!payment) {
			this.logger.error(
				`Payment record not found for Stripe object: ${stripeObjectId}`
			);
			return;
		}

		const userId = payment.clientId;
		const accountId = payment.metadata?.accountId;

		const clientPaymentMethod = await this.clientPaymentMethodModel.findOne({
			where: accountId ? { id: accountId } : { userId },
			include: [{ model: PaymentMethod, as: 'paymentMethod' }]
		});

		if (
			!clientPaymentMethod ||
			clientPaymentMethod.paymentMethod.code !== 'stripe-1'
		) {
			this.logger.error(
				`Stripe configuration not found for payment ${payment.id}`
			);
			return;
		}

		const stripeConfig = clientPaymentMethod.additionalInfo || {};
		const stripeService = new StripeUtil({
			publishableKey: stripeConfig.publishableKey,
			secretKey: stripeConfig.secretKey,
			webhookSecret: stripeConfig.webhookSecret,
			environment: stripeConfig.environment || 'test'
		});

		console.log('stripe config', stripeConfig);

		try {
			// CRITICAL: Pass the raw Buffer here
			const event = stripeService.verifyWebhookSignature(
				rawBody, // Pass Buffer directly
				signature,
				stripeConfig
			);

			const paymentUpdateData: any = {
				metadata: {
					...payment.metadata,
					webhookReceived: true,
					webhookTime: new Date().toISOString(),
					eventType: event.type,
					eventId: event.id
				}
			};

			console.log('event', event);

			if (event.type === 'checkout.session.completed') {
				const session = event.data.object;
				Object.assign(paymentUpdateData, {
					status: 'completed',
					transactionId: session.payment_intent,
					transactionTime: new Date(),
					metadata: {
						...paymentUpdateData.metadata,
						paymentIntentId: session.payment_intent,
						customerEmail: session.customer_details?.email,
						customerName: session.customer_details?.name
					}
				});
			} else if (event.type === 'payment_intent.succeeded') {
				const paymentIntent = event.data.object;
				Object.assign(paymentUpdateData, {
					status: 'completed',
					transactionId: paymentIntent.id,
					transactionTime: new Date(),
					metadata: {
						...paymentUpdateData.metadata,
						chargeId: paymentIntent.latest_charge,
						paymentMethod: paymentIntent.payment_method_types?.[0]
					}
				});
			} else if (event.type === 'payment_intent.payment_failed') {
				Object.assign(paymentUpdateData, {
					status: 'failed',
					metadata: {
						...paymentUpdateData.metadata,
						failureMessage:
							event.data.object.last_payment_error?.message
					}
				});
			}

			await payment.update(paymentUpdateData);

			if (paymentUpdateData.status === 'completed') {
				await this.updateInvoicePaymentStatus(payment.invoiceId);
			}

			return {
				paymentId: payment.id,
				status: paymentUpdateData.status,
				data: eventData
			};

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

			clientPaymentMethod.paymentMethod.code !== 'stripe-1'

		) {

			throw new NotFoundException(

				'Stripe payment method not found for this user'

			);

		}



		const stripeConfig = clientPaymentMethod.additionalInfo || {};

		const stripeService = new StripeUtil({

			publishableKey: stripeConfig.publishableKey,

			secretKey: stripeConfig.secretKey,

			environment: stripeConfig.environment || 'test'

		});



		const sessionId = payment.metadata?.checkoutSessionId;

		if (!sessionId) {

			throw new BadRequestException(

				'No checkout session ID found for this payment'

			);

		}



		const session = await stripeService.retrieveCheckoutSession(sessionId);



		const paymentUpdateData: any = {

			metadata: {

				...payment.metadata,

				statusCheckResponse: session,

				statusCheckTime: new Date().toISOString()

			}

		};



		if (session.payment_status === 'paid') {

			Object.assign(paymentUpdateData, {

				status: 'completed',

				transactionId: session.payment_intent as string,

				transactionTime: new Date()

			});

		} else if (session.status === 'expired') {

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

			sessionStatus: session.status,

			paymentStatus: session.payment_status

		};

	}



	async verifySession(sessionId: string) {
		const payment = await this.paymentModel.findOne({
			where: {
				metadata: {
					[Op.contains]: { checkoutSessionId: sessionId }
				}
			}
		});

		if (!payment) {
			throw new NotFoundException('Payment not found for session ID');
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

