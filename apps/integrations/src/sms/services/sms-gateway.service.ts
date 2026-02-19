import {
    Injectable,
    BadRequestException,
    NotFoundException
} from '@nestjs/common';
import { SmsProvider, SMSProviderType } from '../entities/sms-provider.entity';
import { SMSStatus } from '../entities/sms-log.entity';
import { SmsProviderService } from './sms-provider.service';
import axios from 'axios';

interface ISmsProvider {
    sendSms(
        phoneNumber: string,
        message: string,
        provider: SmsProvider
    ): Promise<{ messageId: string; data: any }>;
}

@Injectable()
export class SmsGatewayService {
    private providers: Map<SMSProviderType, ISmsProvider> = new Map();

    constructor(private smsProviderService: SmsProviderService) {
        this.initializeProviders();
    }

    private initializeProviders() {
        this.providers.set(SMSProviderType.TWILIO, new TwilioProvider());
        this.providers.set(
            SMSProviderType.AFRICAS_TALKING,
            new AfricanIsTalkingProvider()
        );
    }

    async sendSms(
        phoneNumber: string,
        message: string,
        providerId?: string
    ): Promise<{ success: boolean; messageId?: string; error?: string }> {
        try {
            if (!phoneNumber || typeof phoneNumber !== 'string') {
                throw new BadRequestException(
                    `Invalid phoneNumber. Expected string but received: ${JSON.stringify(phoneNumber)}`
                );
            }

            if (!message) {
                throw new BadRequestException('Message cannot be empty');
            }

            const provider = providerId
                ? await this.smsProviderService.getProvider(providerId)
                : await this.smsProviderService.getPrimaryProvider();

            if (!provider) {
                throw new NotFoundException('SMS provider not found');
            }

            if (!provider.is_active) {
                throw new BadRequestException(
                    'Cannot send SMS using an inactive provider'
                );
            }

            const smsProvider = this.providers.get(provider.provider_type);

            if (!smsProvider) {
                throw new BadRequestException(
                    `Provider type "${provider.provider_type}" is not supported`
                );
            }

            const result = await smsProvider.sendSms(
                phoneNumber,
                message,
                provider
            );

            return { success: true, messageId: result.messageId };
        } catch (error: any) {
            console.error('❌ SMS sending error:', error);
            return { success: false, error: error.message };
        }
    }
}

// Twilio Provider Implementation
class TwilioProvider implements ISmsProvider {
    async sendSms(phoneNumber: string, message: string, provider: SmsProvider) {
        try {
            const twilio = require('twilio');
            const client = twilio(provider.account_sid, provider.auth_token);
            const result = await client.messages.create({
                body: message,
                from: provider.from_number,
                to: phoneNumber
            });

            return {
                messageId: result.sid || `twilio_${Date.now()}`,
                data: {
                    provider: 'twilio',
                    timestamp: new Date(),
                    status: result.status
                }
            };
        } catch (error) {
            throw new Error(`Twilio SMS error: ${error.message}`);
        }
    }
}

// ✅ FIXED: Africa's Talking Provider Implementation
class AfricanIsTalkingProvider implements ISmsProvider {
    private readonly baseUrlProd = 'https://api.africastalking.com/version1';
    private readonly baseUrlSandbox =
        'https://api.sandbox.africastalking.com/version1';

    async sendSms(phoneNumber: string, message: string, provider: SmsProvider) {
        try {
            const { api_key, username, sender_id } = provider;

            if (!api_key || !username) {
                throw new BadRequestException(
                    "Africa's Talking configuration missing: api_key and username are required"
                );
            }

            // Decide between sandbox or production
            const baseUrl =
                username === 'sandbox' ? this.baseUrlSandbox : this.baseUrlProd;

            const url = `${baseUrl}/messaging`;

            console.log("🔍 Africa's Talking Debug Info:", {
                username,
                apiKeyLength: api_key?.length,
                apiKeyFirst10: api_key?.substring(0, 10),
                phoneNumber,
                senderId: sender_id,
                url
            });

            // ✅ FIX: Use 'to' parameter (not 'recipients') for URL-encoded form data
            const params = new URLSearchParams({
                username,
                to: phoneNumber, // ✅ Changed from 'recipients'
                message
            });

            // Only add 'from' if sender_id exists
            if (sender_id) {
                params.append('from', sender_id);
            }

            const response = await axios.post(url, params.toString(), {
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                    apiKey: api_key,
                    Accept: 'application/json'
                }
            });

            const data = response.data;
            const sms = data?.SMSMessageData;

            if (!sms) {
                throw new BadRequestException(
                    "Invalid SMS response from Africa's Talking (missing SMSMessageData)"
                );
            }

            // Sandbox: Recipients array may be empty
            if (sms.Recipients && sms.Recipients.length === 0) {
                return {
                    messageId: `AT_SANDBOX_${Date.now()}`,
                    data: {
                        status: 'Accepted',
                        statusCode: 101,
                        number: phoneNumber,
                        cost: '0',
                        provider: 'africas_talking',
                        info: 'Sandbox mode: no recipient details returned',
                        timestamp: new Date()
                    }
                };
            }

            // Production or sandbox when recipient exists
            if (sms.Recipients?.[0]) {
                const r = sms.Recipients[0];

                return {
                    messageId: r.messageId || `AT_${Date.now()}`,
                    data: {
                        status: r.status,
                        statusCode: r.statusCode,
                        number: r.number,
                        cost: r.cost,
                        provider: 'africas_talking',
                        timestamp: new Date()
                    }
                };
            }

            throw new BadRequestException(
                "Invalid SMS response from Africa's Talking (no Recipients information)"
            );
        } catch (error) {
            if (axios.isAxiosError(error)) {
                console.error("❌ Africa's Talking API Error:", {
                    status: error.response?.status,
                    statusText: error.response?.statusText,
                    data: error.response?.data
                });

                throw new Error(
                    `Africa's Talking SMS error: ${
                        error.response?.data?.message ||
                        error.response?.data ||
                        error.message
                    }`
                );
            }

            throw new Error(`Africa's Talking SMS error: ${error.message}`);
        }
    }
}
