import { Injectable, BadRequestException } from '@nestjs/common';
import { ISmsGateway, SmsGatewayResponse } from './sms-gateway.interface';
import axios from 'axios';

@Injectable()
export class AfricasTalkingGateway implements ISmsGateway {
    private readonly baseUrlProd = 'https://api.africastalking.com/version1';
    private readonly baseUrlSandbox =
        'https://api.sandbox.africastalking.com/version1';

    async sendSms(
        phoneNumber: string,
        message: string,
        config: Record<string, any>
    ): Promise<SmsGatewayResponse> {
        try {
            const { apiKey, username, senderId } = config;

            if (!apiKey || !username) {
                throw new BadRequestException(
                    "Africa's Talking configuration missing: apiKey and username are required"
                );
            }

            // Decide between sandbox or production
            const baseUrl =
                username === 'sandbox' ? this.baseUrlSandbox : this.baseUrlProd;

            const url = `${baseUrl}/messaging`;

            // Debug logging
            console.log("🔍 Africa's Talking Debug Info:", {
                username,
                apiKeyLength: apiKey?.length,
                apiKeyFirst10: apiKey?.substring(0, 10),
                phoneNumber,
                senderId,
                url
            });

            const response = await axios.post(
                url,
                new URLSearchParams({
                    username,
                    to: phoneNumber,
                    message,
                    ...(senderId && { from: senderId })
                }).toString(),
                {
                    headers: {
                        'Content-Type': 'application/x-www-form-urlencoded',
                        apiKey: apiKey,
                        Accept: 'application/json'
                    }
                }
            );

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
                    response: {
                        status: 'Accepted',
                        statusCode: 101,
                        number: phoneNumber,
                        cost: '0',
                        info: 'Sandbox mode: no recipient details are returned'
                    }
                };
            }

            // Production or sandbox when recipient exists
            if (sms.Recipients?.[0]) {
                const r = sms.Recipients[0];

                return {
                    messageId: r.messageId || `AT_${Date.now()}`,
                    response: {
                        status: r.status,
                        statusCode: r.statusCode,
                        number: r.number,
                        cost: r.cost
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

                throw new BadRequestException(
                    `Africa's Talking SMS sending failed: ${
                        error.response?.data?.message ||
                        error.response?.data ||
                        error.message
                    }`
                );
            }

            throw new BadRequestException(
                `Africa's Talking SMS sending failed: ${error.message}`
            );
        }
    }
}
