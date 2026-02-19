import { Injectable } from '@nestjs/common';
import axios from 'axios';

@Injectable()
export class Mpesa {
    config: {
        shortcode: any;
        consumerKey: any;
        consumerSecret: any;
        passkey: any; // Added passkey for STK Push
        responseType: any;
        environment: any;
        transactionType: string;
    };
    baseUrl: any;
    authEndpoint: string;
    registerUrlEndpoint: string;
    stkPushEndpoint: string;
    stkQueryEndpoint: string;
    /**
     * Create a new M-Pesa service instance
     * @param {Object} config - Configuration object with client credentials
     */
    constructor(config) {
        this.config = {
            shortcode: config.shortcode,
            consumerKey: config.consumerKey,
            consumerSecret: config.consumerSecret,
            passkey: config.passkey, // Added passkey for STK Push
            responseType: config.responseType || 'Completed',
            environment: config.environment || 'sandbox',
            transactionType:
                config.businessType === 'till'
                    ? 'CustomerBuyGoodsOnline'
                    : 'CustomerPayBillOnline'
        };

        const baseUrls = {
            sandbox: 'https://sandbox.safaricom.co.ke',
            production: 'https://api.safaricom.co.ke'
        };

        this.baseUrl = baseUrls[this.config.environment];
        this.authEndpoint = `${this.baseUrl}/oauth/v1/generate?grant_type=client_credentials`;
        this.registerUrlEndpoint = `${this.baseUrl}/mpesa/c2b/v1/registerurl`;
        this.stkPushEndpoint = `${this.baseUrl}/mpesa/stkpush/v1/processrequest`;
        this.stkQueryEndpoint = `${this.baseUrl}/mpesa/stkpushquery/v1/query`;
    }

    /**
     * Get M-Pesa access token
     * @returns {Promise<string>} access token
     */
    async getAccessToken() {
        try {
            const auth = Buffer.from(
                `${this.config.consumerKey}:${this.config.consumerSecret}`
            ).toString('base64');

            const response = await axios({
                method: 'get',
                url: this.authEndpoint,
                headers: {
                    Authorization: `Basic ${auth}`
                }
            });

            return response.data.access_token;
        } catch (error) {
            console.error('Error getting M-Pesa access token:', error);
            throw new Error(
                'Failed to get M-Pesa access token: ' +
                    (error.response?.data?.errorMessage || error.message)
            );
        }
    }

    /**
     * Register validation and confirmation URLs with M-Pesa
     * @param {Object} options - URL options
     * @returns {Promise<Object>} registration response
     */
    async registerUrls(options) {
        try {
            const token = await this.getAccessToken();

            const response = await axios({
                method: 'post',
                url: this.registerUrlEndpoint,
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                data: {
                    ShortCode: this.config.shortcode,
                    ResponseType: this.config.responseType,
                    ConfirmationURL: options.confirmationUrl,
                    ValidationURL: options.validationUrl
                }
            });

            return response.data;
        } catch (error) {
            console.error('Error registering M-Pesa URLs:', error);
            throw new Error(
                'Failed to register M-Pesa URLs: ' +
                    (error.response?.data?.errorMessage || error.message)
            );
        }
    }

    /**
     * Generate the password for STK Push
     * @returns {string} Base64 encoded password
     */
    generateStkPushPassword() {
        const timestamp = this.getTimestamp();
        const password =
            this.config.shortcode + this.config.passkey + timestamp;
        return Buffer.from(password).toString('base64');
    }

    /**
     * Get current timestamp in the format YYYYMMDDHHmmss
     * @returns {string} Formatted timestamp
     */
    getTimestamp() {
        const date = new Date();
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        const seconds = String(date.getSeconds()).padStart(2, '0');

        return `${year}${month}${day}${hours}${minutes}${seconds}`;
    }

    /**
     * Initiate STK Push payment request
     * @param {Object} paymentDetails - Payment details
     * @returns {Promise<Object>} STK Push response
     */
    async initiateSTKPush(paymentDetails) {
        try {
            const token = await this.getAccessToken();
            const timestamp = this.getTimestamp();
            const password = this.generateStkPushPassword();

            // Format phone number to ensure it has the correct format (2547XXXXXXXX)
            const phoneNumber = this.formatPhoneNumber(
                paymentDetails.phoneNumber
            );

            const response = await axios({
                method: 'post',
                url: this.stkPushEndpoint,
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                data: {
                    BusinessShortCode: this.config.shortcode,
                    Password: password,
                    Timestamp: timestamp,
                    TransactionType: this.config.transactionType,
                    Amount: paymentDetails.amount,
                    PartyA: phoneNumber,
                    PartyB: this.config.shortcode,
                    PhoneNumber: phoneNumber,
                    CallBackURL: paymentDetails.callbackUrl,
                    AccountReference:
                        paymentDetails.accountReference ||
                        paymentDetails.invoiceNumber,
                    TransactionDesc:
                        paymentDetails.transactionDesc ||
                        `Payment for Invoice #${paymentDetails.invoiceNumber}`
                }
            });

            return response.data;
        } catch (error) {
            console.error('Error initiating STK Push:', error);
            throw new Error(
                'Failed to initiate STK Push: ' +
                    (error.response?.data?.errorMessage || error.message)
            );
        }
    }

    /**
     * Query the status of an STK Push request
     * @param {string} checkoutRequestId - The CheckoutRequestID from the STK Push request
     * @returns {Promise<Object>} Query response
     */
    async queryStkPush(checkoutRequestId) {
        try {
            const token = await this.getAccessToken();
            const timestamp = this.getTimestamp();
            const password = this.generateStkPushPassword();

            const response = await axios({
                method: 'post',
                url: this.stkQueryEndpoint,
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                data: {
                    BusinessShortCode: this.config.shortcode,
                    Password: password,
                    Timestamp: timestamp,
                    CheckoutRequestID: checkoutRequestId
                }
            });

            console.log('stk status ==', response.data);

            return response.data;
        } catch (error) {
            console.error('Error querying STK Push status:', error);
            throw new Error(
                'Failed to query STK Push status: ' +
                    (error.response?.data?.errorMessage || error.message)
            );
        }
    }

    /**
     * Format phone number to ensure it's in the correct format for M-Pesa API
     * @param {string} phoneNumber - Phone number to format
     * @returns {string} Formatted phone number
     */
    formatPhoneNumber(phoneNumber) {
        // Remove any non-digit characters
        let digits = phoneNumber.replace(/\D/g, '');

        // If the number starts with '0', replace it with '254'
        if (digits.startsWith('0')) {
            digits = '254' + digits.substring(1);
        }

        // If the number starts with '+', remove it
        if (digits.startsWith('+')) {
            digits = digits.substring(1);
        }

        // If the number doesn't start with '254', add it
        if (!digits.startsWith('254')) {
            digits = '254' + digits;
        }

        return digits;
    }

    /**
     * Validate M-Pesa credentials by attempting to get an access token
     * @returns {Promise<boolean>} Whether credentials are valid
     */
    async validateCredentials() {
        try {
            await this.getAccessToken();
            return true;
        } catch (error) {
            console.error('M-Pesa credentials validation failed:', error);
            return false;
        }
    }
}
