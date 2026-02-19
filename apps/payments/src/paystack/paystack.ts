import { Injectable } from '@nestjs/common';
import axios from 'axios';
import * as crypto from 'crypto'; // Import crypto module

@Injectable()
export class PaystackService {
    private config: {
        publicKey: string;
        secretKey: string;
    };
    private baseUrl: string;

    /**
     * Create a new Paystack service instance
     * @param {Object} config - Configuration object with client credentials
     */
    constructor(config) {
        this.config = {
            publicKey: config.publicKey,
            secretKey: config.secretKey
        };

        this.baseUrl = 'https://api.paystack.co';
    }

    /**
     * Initialize a transaction
     * @param {Object} paymentDetails - Payment details
     * @returns {Promise<Object>} Transaction initialization response
     */
    async initializeTransaction(paymentDetails) {
        try {
            const response = await axios({
                method: 'post',
                url: `${this.baseUrl}/transaction/initialize`,
                headers: {
                    Authorization: `Bearer ${this.config.secretKey}`,
                    'Content-Type': 'application/json'
                },
                data: {
                    email: paymentDetails.email,
                    amount: Math.round(paymentDetails.amount), // Convert to kobo/cents
                    // currency: paymentDetails.currency || 'NGN',
                    currency: "KES",
                    reference: paymentDetails.reference,
                    callback_url: paymentDetails.callbackUrl,
                    metadata: {
                        invoice_id: paymentDetails.invoiceId,
                        custom_fields: [
                            {
                                display_name: 'Invoice ID',
                                variable_name: 'invoice_id',
                                value: paymentDetails.invoiceId
                            },
                            {
                                display_name: 'Description',
                                variable_name: 'description',
                                value:
                                    paymentDetails.description ||
                                    `Payment for Invoice ${paymentDetails.invoiceId}`
                            }
                        ]
                    }
                }
            });

            return response.data;
        } catch (error) {
            console.error('Error initializing Paystack transaction:', error);
            throw new Error(
                'Failed to initialize Paystack transaction: ' +
                    (error.response?.data?.message || error.message)
            );
        }
    }

    /**
     * Verify a transaction
     * @param {string} reference - Transaction reference
     * @returns {Promise<Object>} Transaction verification response
     */
    async verifyTransaction(reference) {
        try {
            const response = await axios({
                method: 'get',
                url: `${this.baseUrl}/transaction/verify/${reference}`,
                headers: {
                    Authorization: `Bearer ${this.config.secretKey}`,
                    'Content-Type': 'application/json'
                }
            });

            return response.data;
        } catch (error) {
            console.error('Error verifying Paystack transaction:', error);
            throw new Error(
                'Failed to verify Paystack transaction: ' +
                    (error.response?.data?.message || error.message)
            );
        }
    }

    /**
     * Get transaction details
     * @param {string} transactionId - Transaction ID
     * @returns {Promise<Object>} Transaction details
     */
    async getTransaction(transactionId) {
        try {
            const response = await axios({
                method: 'get',
                url: `${this.baseUrl}/transaction/${transactionId}`,
                headers: {
                    Authorization: `Bearer ${this.config.secretKey}`,
                    'Content-Type': 'application/json'
                }
            });

            return response.data;
        } catch (error) {
            console.error('Error getting Paystack transaction:', error);
            throw new Error(
                'Failed to get Paystack transaction: ' +
                    (error.response?.data?.message || error.message)
            );
        }
    }

    /**
     * Verify webhook signature
     * @param {string} signature - Paystack signature header
     * @param {string} body - Raw request body
     * @returns {boolean} Whether signature is valid
     */
    verifyWebhookSignature(signature, body) {
        try {
            const hash = crypto
                .createHmac('sha512', this.config.secretKey)
                .update(body)
                .digest('hex');

            return hash === signature;
        } catch (error) {
            console.error('Error verifying Paystack webhook signature:', error);
            return false;
        }
    }

    /**
     * Validate Paystack credentials by attempting to list transactions
     * @returns {Promise<boolean>} Whether credentials are valid
     */
    async validateCredentials() {
        try {
            await axios({
                method: 'get',
                url: `${this.baseUrl}/transaction?perPage=1`,
                headers: {
                    Authorization: `Bearer ${this.config.secretKey}`,
                    'Content-Type': 'application/json'
                }
            });
            return true;
        } catch (error) {
            console.error('Paystack credentials validation failed:', error);
            return false;
        }
    }
}
