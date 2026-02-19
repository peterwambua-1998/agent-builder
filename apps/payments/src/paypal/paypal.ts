import { Inject, Injectable } from '@nestjs/common';
import axios from 'axios';

interface PaypalClientConfig {
    clientId: string; // Platform's client ID
    clientSecret: string; // Platform's client secret
    environment?: 'sandbox' | 'live';
    webhookId?: string; // Platform's webhook ID
}

@Injectable()
export class PaypalClient {
    private config: PaypalClientConfig & {
        accessToken?: string;
        refreshToken?: string;
        tokenExpiry?: number;
    };
    private baseUrl: string;

    constructor(@Inject('PaypalClientConfig') config: PaypalClientConfig) {
        console.log('🔧 PaypalClient: Constructor called');
        console.log('🔧 PaypalClient: Config received:', {
            clientId: config.clientId ? `${config.clientId.substring(0, 10)}...` : 'undefined',
            clientSecret: config.clientSecret ? '***hidden***' : 'undefined',
            environment: config.environment,
            webhookId: config.webhookId
        });

        this.config = {
            clientId: config.clientId,
            clientSecret: config.clientSecret,
            environment: config.environment || 'sandbox',
            webhookId: config.webhookId
        };

        const baseUrls = {
            sandbox: 'https://api-m.sandbox.paypal.com',
            live: 'https://api-m.paypal.com'
        };

        this.baseUrl = baseUrls[this.config.environment as 'sandbox' | 'live'];
        console.log('🔧 PaypalClient: Base URL set to:', this.baseUrl);
        console.log('🔧 PaypalClient: Constructor completed');
    }

    /**
     * Get PayPal access token for the platform, refreshing if necessary.
     * This token is used for platform-level API calls (e.g., Partner Referrals).
     * @returns {Promise<string>} access token
     */
    async getPlatformAccessToken(): Promise<string> {
        console.log('🔑 getPlatformAccessToken: Method called');
        
        try {
            console.log('🔑 getPlatformAccessToken: Checking token validity');
            console.log('🔑 getPlatformAccessToken: Current token exists:', !!this.config.accessToken);
            console.log('🔑 getPlatformAccessToken: Token expiry:', this.config.tokenExpiry);
            console.log('🔑 getPlatformAccessToken: Current time:', Date.now());

            // Check if token is still valid
            if (
                this.config.accessToken &&
                this.config.tokenExpiry &&
                Date.now() < this.config.tokenExpiry
            ) {
                console.log('✅ getPlatformAccessToken: Using cached token (still valid)');
                return this.config.accessToken;
            }

            console.log('🔄 getPlatformAccessToken: Token expired or not found, requesting new token');

            if (!this.config.clientId || !this.config.clientSecret) {
                console.error('❌ getPlatformAccessToken: Missing credentials');
                throw new Error(
                    'PayPal platform client credentials are required for token generation.'
                );
            }

            console.log('🔑 getPlatformAccessToken: Encoding credentials');
            const auth = Buffer.from(
                `${this.config.clientId}:${this.config.clientSecret}`
            ).toString('base64');
            console.log('🔑 getPlatformAccessToken: Credentials encoded successfully');

            const requestUrl = `${this.baseUrl}/v1/oauth2/token`;
            console.log('🌐 getPlatformAccessToken: Making token request to:', requestUrl);

            const response = await axios({
                method: 'post',
                url: requestUrl,
                headers: {
                    Accept: 'application/json',
                    'Accept-Language': 'en_US',
                    Authorization: `Basic ${auth}`,
                    'Content-Type': 'application/x-www-form-urlencoded'
                },
                data: 'grant_type=client_credentials'
            });

            console.log('✅ getPlatformAccessToken: Token request successful');
            console.log('🔑 getPlatformAccessToken: Response status:', response.status);
            console.log('🔑 getPlatformAccessToken: Token type:', response.data.token_type);
            console.log('🔑 getPlatformAccessToken: Expires in (seconds):', response.data.expires_in);

            this.config.accessToken = response.data.access_token;
            // Set expiry time with a small buffer (5 minutes)
            this.config.tokenExpiry =
                Date.now() + response.data.expires_in * 1000 - 5 * 60 * 1000;

            console.log('💾 getPlatformAccessToken: Token cached successfully');
            console.log('💾 getPlatformAccessToken: New expiry time:', this.config.tokenExpiry);
            console.log('✅ getPlatformAccessToken: Returning access token');

            return this.config.accessToken!;
        } catch (error: any) {
            console.error('❌ getPlatformAccessToken: Error occurred');
            console.error('❌ getPlatformAccessToken: Error message:', error.message);
            console.error('❌ getPlatformAccessToken: Error response:', error.response?.data);
            console.error('❌ getPlatformAccessToken: Error status:', error.response?.status);
            
            throw new Error(
                'Failed to get PayPal platform access token: ' +
                    (error.response?.data?.error_description || error.message)
            );
        }
    }

    /**
     * Initiate the PayPal Partner Referral flow.
     * @param {string} userId - Your internal user ID for tracking.
     * @param {string} projectId - Your internal project ID for tracking.
     * @param {string} returnUrl - The URL PayPal redirects back to after consent.
     * @returns {Promise<string>} The action_url to redirect the user to.
     */
   async createPartnerReferral(
    userId: string,
    projectId: string,
    returnUrl: string
): Promise<string> {
    console.log('🤝 createPartnerReferral: Method called');
    console.log('🤝 createPartnerReferral: Parameters:', { userId, projectId, returnUrl });
    
    try {
        const token = await this.getPlatformAccessToken();
        const trackingId = `${userId}:${projectId}`;

        const payload: any = {
            tracking_id: trackingId,
            operations: [
                {
                    operation: 'API_INTEGRATION',
                    api_integration_preference: {
                        rest_api_integration: {
                            integration_method: 'PAYPAL',
                            integration_type: 'THIRD_PARTY',
                            third_party_details: {
                                features: [
                                    'PAYMENT',
                                    'REFUND',
                                    'PARTNER_FEE',
                                    'ACCESS_MERCHANT_INFORMATION',
                                    'READ_SELLER_DISPUTE',
                                    'UPDATE_SELLER_DISPUTE',
                                    'VAULT' 
                                ]
                            }
                        }
                    }
                }
            ],
            products: ['PPCP'],
            legal_consents: [
                {
                    type: 'SHARE_DATA_CONSENT',
                    granted: true
                }
            ],
            partner_config_override: {
                return_url: returnUrl,
                return_url_description: 'Return to complete your integration',
                action_renewal_url: returnUrl,
                show_add_credit_card: true
            }
        };

        // REMOVE THIS ENTIRE BLOCK - partner_id is not valid in v2 API
        // if (process.env.PAYPAL_PARTNER_MERCHANT_ID) {
        //     payload.partner_config_override.partner_id = process.env.PAYPAL_PARTNER_MERCHANT_ID;
        //     console.log('🆔 createPartnerReferral: Partner Merchant ID added');
        // }

        console.log('📦 createPartnerReferral: Payload created');

        const headers: any = {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
        };

        if (process.env.PAYPAL_BN_CODE) {
            headers['PayPal-Partner-Attribution-Id'] = process.env.PAYPAL_BN_CODE;
        }

        const response = await axios({
            method: 'post',
            url: `${this.baseUrl}/v2/customer/partner-referrals`,
            headers: headers,
            data: payload
        });

        console.log('✅ createPartnerReferral: API request successful');

        const actionUrl = response.data.links.find(
            (l: any) => l.rel === 'action_url'
        )?.href;

        if (!actionUrl) {
            throw new Error('Action URL not found in PayPal response');
        }

        console.log('✅ createPartnerReferral: Action URL found:', actionUrl);
        return actionUrl;

    } catch (error: any) {
        console.error('❌ createPartnerReferral: Error occurred');
        console.error('❌ createPartnerReferral: Error:', error.response?.data || error.message);
        throw new Error(
            'Failed to create PayPal partner referral: ' +
                (error.response?.data?.message || error.response?.data?.error_description || error.message)
        );
    }
}

    /**
     * NEW METHOD: Get merchant access token using the merchant ID
     * This uses the "Managed Permissions" approach with target_subject
     * @param {string} merchantIdInPayPal - The merchant's PayPal ID (e.g., MHJF8VAMNPBU6)
     * @returns {Promise<Object>} Token response containing access_token, refresh_token, expires_in
     */
    async getMerchantAccessToken(merchantIdInPayPal: string): Promise<{
        access_token: string;
        refresh_token: string;
        expires_in: number;
    }> {
        console.log('🔑 getMerchantAccessToken: Method called');
        console.log('🔑 getMerchantAccessToken: Merchant ID:', merchantIdInPayPal);

        try {
            const token = await this.getPlatformAccessToken();
            console.log('✅ getMerchantAccessToken: Platform token obtained');

            const requestUrl = `${this.baseUrl}/v1/oauth2/token`;
            console.log('🌐 getMerchantAccessToken: Making API request to:', requestUrl);

            const response = await axios({
                method: 'post',
                url: requestUrl,
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                    Authorization: `Bearer ${token}`
                },
                data: new URLSearchParams({
                    grant_type: 'client_credentials',
                    target_subject: merchantIdInPayPal
                }).toString()
            });

            console.log('✅ getMerchantAccessToken: Token obtained successfully');
            console.log('📥 getMerchantAccessToken: Response status:', response.status);
            console.log('📥 getMerchantAccessToken: Token type:', response.data.token_type);
            console.log('📥 getMerchantAccessToken: Expires in (seconds):', response.data.expires_in);
            console.log('📥 getMerchantAccessToken: Has refresh token:', !!response.data.refresh_token);

            return {
                access_token: response.data.access_token,
                refresh_token: response.data.refresh_token || null,
                expires_in: response.data.expires_in
            };
        } catch (error: any) {
            console.error('❌ getMerchantAccessToken: Error occurred');
            console.error('❌ getMerchantAccessToken: Error message:', error.message);
            console.error('❌ getMerchantAccessToken: Error response:', error.response?.data);
            console.error('❌ getMerchantAccessToken: Error status:', error.response?.status);
            
            throw new Error(
                'Failed to get merchant access token: ' +
                    (error.response?.data?.error_description || error.message)
            );
        }
    }

    /**
     * Get tracking info from access token to extract userId and projectId
     * @param {string} accessToken - Subscriber's PayPal access token.
     * @returns {Promise<Object>} Token info including tracking_id
     */
    async getTokenInfo(accessToken: string): Promise<any> {
        console.log('ℹ️ getTokenInfo: Method called');

        try {
            const requestUrl = `${this.baseUrl}/v1/oauth2/token/userinfo`;
            console.log('🌐 getTokenInfo: Making API request to:', requestUrl);

            const response = await axios({
                method: 'get',
                url: requestUrl,
                headers: {
                    Authorization: `Bearer ${accessToken}`
                }
            });

            console.log('✅ getTokenInfo: API request successful');
            return response.data;
        } catch (error: any) {
            console.error('❌ getTokenInfo: Error occurred');
            console.error('❌ getTokenInfo: Error:', error.response?.data || error.message);
            throw new Error(
                'Failed to get token info: ' +
                    (error.response?.data?.message || error.message)
            );
        }
    }

    /**
     * Exchange authorization code for subscriber's access and refresh tokens.
     * @param {string} code - Authorization code from PayPal.
     * @param {string} redirectUri - The URL PayPal redirected back to.
     * @returns {Promise<Object>} Token response containing access_token, refresh_token, expires_in.
     */
    async exchangeCodeForTokens(
        code: string,
        redirectUri: string
    ): Promise<any> {
        console.log('🔄 exchangeCodeForTokens: Method called');

        if (!this.config.clientId || !this.config.clientSecret) {
            console.error('❌ exchangeCodeForTokens: Missing credentials');
            throw new Error(
                'PayPal platform client credentials are required for token exchange.'
            );
        }

        console.log('🔑 exchangeCodeForTokens: Encoding credentials');
        const auth = Buffer.from(
            `${this.config.clientId}:${this.config.clientSecret}`
        ).toString('base64');

        try {
            const requestUrl = `${this.baseUrl}/v1/oauth2/token`;
            const requestData = `grant_type=authorization_code&code=${code}&redirect_uri=${encodeURIComponent(redirectUri)}`;
            
            console.log('🌐 exchangeCodeForTokens: Making API request to:', requestUrl);

            const response = await axios({
                method: 'post',
                url: requestUrl,
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                    Authorization: `Basic ${auth}`
                },
                data: requestData
            });

            console.log('✅ exchangeCodeForTokens: API request successful');
            console.log('📥 exchangeCodeForTokens: Has refresh token:', !!response.data.refresh_token);
            
            return response.data;
        } catch (error: any) {
            console.error('❌ exchangeCodeForTokens: Error occurred');
            console.error('❌ exchangeCodeForTokens: Error:', error.response?.data || error.message);
            throw new Error(
                'Failed to exchange code for tokens: ' +
                    (error.response?.data?.error_description || error.message)
            );
        }
    }

    /**
     * Get merchant ID using a subscriber's access token.
     * @param {string} accessToken - Subscriber's PayPal access token.
     * @returns {Promise<string>} Merchant ID
     */
    async getMerchantId(accessToken: string): Promise<string> {
        console.log('🏪 getMerchantId: Method called');

        try {
            const requestUrl = `${this.baseUrl}/v1/oauth2/tokeninfo`;
            console.log('🌐 getMerchantId: Making API request to:', requestUrl);

            const response = await axios({
                method: 'get',
                url: requestUrl,
                headers: {
                    Authorization: `Bearer ${accessToken}`
                }
            });

            console.log('✅ getMerchantId: API request successful');

            const merchantId = response.data.payer_id ||
                response.data.user_id ||
                response.data.merchant_id;

            console.log('🏪 getMerchantId: Merchant ID found:', merchantId);
            return merchantId;
        } catch (error: any) {
            console.error('❌ getMerchantId: Error occurred');
            console.error('❌ getMerchantId: Error:', error.response?.data || error.message);
            throw new Error(
                'Failed to get PayPal merchant ID: ' +
                    (error.response?.data?.message || error.message)
            );
        }
    }

/**
 * Get merchant credentials (Client ID and Secret)
 * This requires being a certified PayPal partner and having the right permissions
 * @param {string} merchantIdInPayPal - The merchant's PayPal ID (e.g., MHJF8VAMNPBU6)
 * @param {string} partnerId - Your partner merchant ID
 * @returns {Promise<Object>} Merchant credentials including client_id and client_secret
 */
async getMerchantCredentials(
    merchantIdInPayPal: string,
    partnerId: string
): Promise<{
    client_id: string;
    client_secret: string;
    payer_id: string;
}> {
    console.log('🔐 getMerchantCredentials: Method called');
    console.log('🔐 getMerchantCredentials: Merchant ID:', merchantIdInPayPal);
    console.log('🔐 getMerchantCredentials: Partner ID:', partnerId);

    try {
        const token = await this.getPlatformAccessToken();
        console.log('✅ getMerchantCredentials: Platform token obtained');

        const requestUrl = `${this.baseUrl}/v1/customer/partners/${partnerId}/merchant-integrations/${merchantIdInPayPal}`;
        console.log('🌐 getMerchantCredentials: Making API request to:', requestUrl);

        const response = await axios({
            method: 'get',
            url: requestUrl,
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`
            }
        });

        console.log('✅ getMerchantCredentials: Credentials retrieved successfully');
        console.log('📥 getMerchantCredentials: Response status:', response.status);
        console.log('📥 getMerchantCredentials: Has Client ID:', !!response.data.client_id);
        console.log('📥 getMerchantCredentials: Has Client Secret:', !!response.data.client_secret);
        console.log('📥 getMerchantCredentials: Payer ID:', response.data.payer_id);
        
        return {
            client_id: response.data.client_id,
            client_secret: response.data.client_secret,
            payer_id: response.data.payer_id
        };
    } catch (error: any) {
        console.error('❌ getMerchantCredentials: Error occurred');
        console.error('❌ getMerchantCredentials: Error message:', error.message);
        console.error('❌ getMerchantCredentials: Error response:', error.response?.data);
        console.error('❌ getMerchantCredentials: Error status:', error.response?.status);
        
        // Provide more context about common errors
        if (error.response?.status === 404) {
            throw new Error(
                'Merchant integration not found. This could mean: ' +
                '1) The merchant has not completed onboarding, ' +
                '2) You are not a certified PayPal partner, or ' +
                '3) The merchant ID is incorrect.'
            );
        } else if (error.response?.status === 401 || error.response?.status === 403) {
            throw new Error(
                'Not authorized to access merchant credentials. ' +
                'Ensure you are a certified PayPal partner with the correct permissions.'
            );
        }
        
        throw new Error(
            'Failed to get merchant credentials: ' +
                (error.response?.data?.message || error.response?.data?.error_description || error.message)
        );
    }
}
    /**
     * Refresh a merchant's access token
     * @param {string} refreshToken - The refresh token
     * @returns {Promise<Object>} New token data
     */
    async refreshMerchantToken(refreshToken: string): Promise<{
        access_token: string;
        refresh_token: string;
        expires_in: number;
    }> {
        console.log('🔄 refreshMerchantToken: Method called');

        try {
            const auth = Buffer.from(
                `${this.config.clientId}:${this.config.clientSecret}`
            ).toString('base64');

            const response = await axios({
                method: 'post',
                url: `${this.baseUrl}/v1/oauth2/token`,
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                    Authorization: `Basic ${auth}`
                },
                data: new URLSearchParams({
                    grant_type: 'refresh_token',
                    refresh_token: refreshToken
                }).toString()
            });

            console.log('✅ refreshMerchantToken: Token refreshed successfully');
            
            return {
                access_token: response.data.access_token,
                refresh_token: response.data.refresh_token || refreshToken,
                expires_in: response.data.expires_in
            };
        } catch (error: any) {
            console.error('❌ refreshMerchantToken: Error occurred');
            console.error('❌ refreshMerchantToken: Error:', error.response?.data || error.message);
            throw new Error(
                'Failed to refresh merchant token: ' +
                    (error.response?.data?.error_description || error.message)
            );
        }
    }

    /**
     * Get a subscriber's access token, refreshing if necessary.
     * This token is used for API calls on behalf of a specific subscriber.
     * @param {string} refreshToken - Subscriber's refresh token.
     * @param {string} currentAccessToken - Subscriber's current access token (optional, for expiry check).
     * @param {number} tokenExpiry - Subscriber's current token expiry (optional, for expiry check).
     * @returns {Promise<string>} Subscriber's access token.
     */
    async getSubscriberAccessToken(
        refreshToken: string,
        currentAccessToken?: string,
        tokenExpiry?: number
    ): Promise<string> {
        console.log('🔑 getSubscriberAccessToken: Method called');

        try {
            console.log('🔑 getSubscriberAccessToken: Checking token validity');

            if (currentAccessToken && tokenExpiry && Date.now() < tokenExpiry) {
                console.log('✅ getSubscriberAccessToken: Using cached token (still valid)');
                return currentAccessToken;
            }

            console.log('🔄 getSubscriberAccessToken: Token expired or not found, refreshing token');

            const tokenData = await this.refreshMerchantToken(refreshToken);
            console.log('✅ getSubscriberAccessToken: Token refreshed successfully');
            
            return tokenData.access_token;
        } catch (error: any) {
            console.error('❌ getSubscriberAccessToken: Error occurred');
            console.error('❌ getSubscriberAccessToken: Error:', error.message);
            throw new Error(
                'Failed to get PayPal subscriber access token: ' +
                    (error.response?.data?.error_description || error.message)
            );
        }
    }

    /**
     * Create a PayPal order on behalf of a connected merchant.
     * @param {Object} paymentDetails - Payment details.
     * @param {string} merchantId - The merchant ID of the subscriber to receive the payment.
     * @param {string} subscriberAccessToken - The access token for the subscriber.
     * @returns {Promise<Object>} PayPal order
     */
    async createOrder(
        paymentDetails: any,
        merchantId: string,
        subscriberAccessToken: string
    ) {
        console.log('💳 createOrder: Method called');

        try {
            const orderPayload: any = {
                intent: 'CAPTURE',
                purchase_units: [
                    {
                        reference_id: paymentDetails.invoiceId,
                        description:
                            paymentDetails.description ||
                            `Payment for Invoice ${paymentDetails.invoiceId}`,
                        custom_id: paymentDetails.referenceNumber,
                        amount: {
                            currency_code: paymentDetails.currency || 'USD',
                            value: paymentDetails.amount.toFixed(2)
                        },
                        payee: {
                            merchant_id: merchantId
                        }
                    }
                ],
                application_context: {
                    brand_name: paymentDetails.brandName || 'Your Store',
                    landing_page: 'BILLING',
                    user_action: 'PAY_NOW',
                    return_url:
                        paymentDetails.successUrl ||
                        `${process.env.FRONTEND_URL}/payment/success`,
                    cancel_url:
                        paymentDetails.cancelUrl ||
                        `${process.env.FRONTEND_URL}/payment/cancel`
                }
            };

            if (paymentDetails.items && paymentDetails.items.length > 0) {
                orderPayload.purchase_units[0].items = paymentDetails.items.map(
                    (item: any) => ({
                        name: item.name,
                        quantity: item.quantity.toString(),
                        unit_amount: {
                            currency_code: paymentDetails.currency || 'USD',
                            value: item.price.toFixed(2)
                        },
                        description: item.description
                    })
                );
            }

            const response = await axios({
                method: 'post',
                url: `${this.baseUrl}/v2/checkout/orders`,
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${subscriberAccessToken}`
                },
                data: orderPayload
            });

            console.log('✅ createOrder: Order created successfully');
            return response.data;
        } catch (error: any) {
            console.error('❌ createOrder: Error occurred');
            console.error('❌ createOrder: Error:', error.response?.data || error.message);
            throw new Error(
                'Failed to create PayPal order: ' +
                    (error.response?.data?.message || error.message)
            );
        }
    }

    /**
     * Capture a PayPal order payment on behalf of a connected merchant.
     * @param {string} orderId - PayPal order ID.
     * @param {string} subscriberAccessToken - The access token for the subscriber.
     * @returns {Promise<Object>} Capture details.
     */
    async captureOrder(orderId: string, subscriberAccessToken: string) {
        console.log('💰 captureOrder: Method called');

        try {
            const response = await axios({
                method: 'post',
                url: `${this.baseUrl}/v2/checkout/orders/${orderId}/capture`,
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${subscriberAccessToken}`
                }
            });

            console.log('✅ captureOrder: Order captured successfully');
            return response.data;
        } catch (error: any) {
            console.error('❌ captureOrder: Error occurred');
            console.error('❌ captureOrder: Error:', error.response?.data || error.message);
            throw new Error(
                'Failed to capture PayPal order: ' +
                    (error.response?.data?.message || error.message)
            );
        }
    }

    /**
     * Get order details on behalf of a connected merchant.
     * @param {string} orderId - PayPal order ID.
     * @param {string} subscriberAccessToken - The access token for the subscriber.
     * @returns {Promise<Object>} Order details.
     */
    async getOrderDetails(orderId: string, subscriberAccessToken: string) {
        console.log('📋 getOrderDetails: Method called');

        try {
            const response = await axios({
                method: 'get',
                url: `${this.baseUrl}/v2/checkout/orders/${orderId}`,
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${subscriberAccessToken}`
                }
            });

            console.log('✅ getOrderDetails: Order details retrieved successfully');
            return response.data;
        } catch (error: any) {
            console.error('❌ getOrderDetails: Error occurred');
            console.error('❌ getOrderDetails: Error:', error.response?.data || error.message);
            throw new Error(
                'Failed to get PayPal order details: ' +
                    (error.response?.data?.message || error.message)
            );
        }
    }

    /**
     * Verify webhook signature.
     * This uses the platform's access token and webhook ID.
     * @param {Object} headers - Request headers.
     * @param {string} body - Raw request body.
     * @returns {Promise<boolean>} Whether signature is valid.
     */
    async verifyWebhookSignature(headers: any, body: string): Promise<boolean> {
        console.log('🔐 verifyWebhookSignature: Method called');

        try {
            if (!this.config.webhookId) {
                console.warn('⚠️ verifyWebhookSignature: PayPal Webhook ID not configured');
                return true;
            }

            const token = await this.getPlatformAccessToken();

            const verificationPayload = {
                auth_algo: headers['paypal-auth-algo'],
                cert_url: headers['paypal-cert-url'],
                transmission_id: headers['paypal-transmission-id'],
                transmission_sig: headers['paypal-transmission-sig'],
                transmission_time: headers['paypal-transmission-time'],
                webhook_id: this.config.webhookId,
                webhook_event: JSON.parse(body)
            };

            const response = await axios({
                method: 'post',
                url: `${this.baseUrl}/v1/notifications/verify-webhook-signature`,
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                data: verificationPayload
            });

            const isValid = response.data.verification_status === 'SUCCESS';
            console.log(isValid ? '✅ verifyWebhookSignature: Signature is VALID' : '❌ verifyWebhookSignature: Signature is INVALID');
            
            return isValid;
        } catch (error: any) {
            console.error('❌ verifyWebhookSignature: Error occurred');
            console.error('❌ verifyWebhookSignature: Error:', error.message);
            return false;
        }
    }

    /**
 * Add this method to your PaypalClient class to verify partner info
 */
async verifyPartnerInfo(): Promise<any> {
    console.log('🔍 verifyPartnerInfo: Method called');
    
    try {
        const token = await this.getPlatformAccessToken();
        console.log('✅ verifyPartnerInfo: Platform token obtained');

        // Method 1: Get token info to see what payer_id is returned
        const requestUrl = `${this.baseUrl}/v1/identity/oauth2/userinfo?schema=paypalv1.1`;
        console.log('🌐 verifyPartnerInfo: Making API request to:', requestUrl);

        const response = await axios({
            method: 'get',
            url: requestUrl,
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`
            }
        });

        console.log('✅ verifyPartnerInfo: API request successful');
        console.log('📋 verifyPartnerInfo: Full response:', JSON.stringify(response.data, null, 2));
        
        return {
            payer_id: response.data.payer_id,
            user_id: response.data.user_id,
            email: response.data.emails?.[0]?.value,
            account_type: response.data.account_type,
            name: response.data.name,
            verified_account: response.data.verified_account
        };
    } catch (error: any) {
        console.error('❌ verifyPartnerInfo: Error occurred');
        console.error('❌ verifyPartnerInfo: Error message:', error.message);
        console.error('❌ verifyPartnerInfo: Error response:', error.response?.data);
        console.error('❌ verifyPartnerInfo: Error status:', error.response?.status);
        
        throw new Error(
            'Failed to get partner info: ' +
                (error.response?.data?.message || error.response?.data?.error_description || error.message)
        );
    }
}


}