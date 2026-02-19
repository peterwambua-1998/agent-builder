import { Injectable } from '@nestjs/common';
import Stripe from 'stripe';

@Injectable()
export class StripeService {
    private stripe: Stripe;
    private config: {
        publishableKey: string;
        secretKey: string;
        webhookSecret?: string;
        accountType: string;
        environment: string;
    };

    /**
     * Create a new Stripe service instance
     * @param {Object} config - Configuration object with client credentials
     */
    constructor(config) {
        this.config = {
            publishableKey: config.publishableKey,
            secretKey: config.secretKey,
            webhookSecret: config.webhookSecret,
            accountType: config.accountType || 'standard',
            environment: config.environment || 'test'
        };

        this.stripe = new Stripe(this.config.secretKey, {
            apiVersion: '2025-08-27.basil'
        });
    }

    /**
     * Create a payment intent
     * @param {Object} paymentDetails - Payment details
     * @returns {Promise<Stripe.PaymentIntent>} Payment intent
     */
    async createPaymentIntent(paymentDetails) {
        try {
            const paymentIntent = await this.stripe.paymentIntents.create({
                amount: Math.round(paymentDetails.amount * 100), // Convert to cents
                currency: paymentDetails.currency || 'usd',
                description: paymentDetails.description,
                metadata: {
                    invoiceId: paymentDetails.invoiceId,
                    referenceNumber: paymentDetails.referenceNumber
                },
                ...(paymentDetails.customer?.email && {
                    receipt_email: paymentDetails.customer.email
                })
            });

            console.log('intent', paymentIntent)

            return paymentIntent;
        } catch (error) {
            console.error('Error creating payment intent:', error);
            throw new Error(
                'Failed to create payment intent: ' + error.message
            );
        }
    }

    /**
     * Create a checkout session
     * @param {Object} paymentDetails - Payment details
     * @returns {Promise<Stripe.Checkout.Session>} Checkout session
     */
    async createCheckoutSession(paymentDetails) {
        try {
            const session = await this.stripe.checkout.sessions.create({
                payment_method_types: ['card'],
                line_items: [
                    {
                        price_data: {
                            currency: paymentDetails.currency || 'usd',
                            product_data: {
                                name:
                                    paymentDetails.description ||
                                    `Invoice #${paymentDetails.invoiceId}`
                            },
                            unit_amount: Math.round(paymentDetails.amount) // Convert to cents
                        },
                        quantity: 1
                    }
                ],
                mode: 'payment',
                success_url:
                    `${process.env.FRONTEND_URL}/payment/success?session_id={CHECKOUT_SESSION_ID}&invoiceId=${paymentDetails.invoiceId}`,
                cancel_url:
                    `${process.env.FRONTEND_URL}/payment/cancel`,
                metadata: {
                    invoiceId: paymentDetails.invoiceId,
                    referenceNumber: paymentDetails.referenceNumber
                },
                ...(paymentDetails.customer?.email && {
                    customer_email: paymentDetails.customer.email
                })
            });

            return session;
        } catch (error) {
            console.error('Error creating checkout session:', error);
            throw new Error(
                'Failed to create checkout session: ' + error.message
            );
        }
    }

    /**
     * Retrieve a payment intent
     * @param {string} paymentIntentId - Payment intent ID
     * @returns {Promise<Stripe.PaymentIntent>} Payment intent
     */
    async retrievePaymentIntent(paymentIntentId) {
        try {
            return await this.stripe.paymentIntents.retrieve(paymentIntentId);
        } catch (error) {
            console.error('Error retrieving payment intent:', error);
            throw new Error(
                'Failed to retrieve payment intent: ' + error.message
            );
        }
    }

    /**
     * Retrieve a checkout session
     * @param {string} sessionId - Checkout session ID
     * @returns {Promise<Stripe.Checkout.Session>} Checkout session
     */
    async retrieveCheckoutSession(sessionId) {
        try {
            return await this.stripe.checkout.sessions.retrieve(sessionId);
        } catch (error) {
            console.error('Error retrieving checkout session:', error);
            throw new Error(
                'Failed to retrieve checkout session: ' + error.message
            );
        }
    }

    /**
     * Verify webhook signature
     * @param {string} payload - Raw request body
     * @param {string} signature - Stripe signature header
     * @returns {Object} Event object
     */
    verifyWebhookSignature(payload, signature, stripeConfig: any) {
        try {
            if (!this.config.webhookSecret) {
                throw new Error('Webhook secret not configured');
            }
            return this.stripe.webhooks.constructEvent(
                payload,
                signature,
                stripeConfig.webhookSecret
            );
        } catch (error) {
            console.error('Error verifying webhook signature:', error);
            throw new Error(
                'Failed to verify webhook signature: ' + error.message
            );
        }
    }

    /**
     * Validate Stripe credentials by attempting to list customers
     * @returns {Promise<boolean>} Whether credentials are valid
     */
    async validateCredentials() {
        try {
            await this.stripe.customers.list({ limit: 1 });
            return true;
        } catch (error) {
            console.error('Stripe credentials validation failed:', error);
            return false;
        }
    }
}
