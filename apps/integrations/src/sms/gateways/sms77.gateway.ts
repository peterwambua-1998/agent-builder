import { Injectable, BadRequestException } from '@nestjs/common';
import { ISmsGateway, SmsGatewayResponse } from './sms-gateway.interface';
import axios from 'axios';

@Injectable()
export class Sms77Gateway implements ISmsGateway {
    private readonly baseUrl = 'https://gateway.sms77.io/api';

    async sendSms(
        phoneNumber: string,
        message: string,
        config: Record<string, any>
    ): Promise<SmsGatewayResponse> {
        try {
            const { apiKey, senderId } = config;

            if (!apiKey) {
                throw new BadRequestException(
                    'SMS77 configuration missing: apiKey is required'
                );
            }

            const response = await axios.post(`${this.baseUrl}/sms`, null, {
                params: {
                    p: apiKey,
                    to: phoneNumber,
                    text: message,
                    ...(senderId && { from: senderId }),
                    json: 1
                }
            });

            const data = response.data;

            // SMS77 returns "100" for success
            if (data.success !== '100') {
                throw new BadRequestException(
                    `SMS77 error code: ${data.success}`
                );
            }

            return {
                messageId: data.messages?.[0]?.id || `SMS77_${Date.now()}`,
                response: {
                    success: data.success,
                    totalPrice: data.total_price,
                    balance: data.balance,
                    messages: data.messages
                }
            };
        } catch (error) {
            if (axios.isAxiosError(error)) {
                throw new BadRequestException(
                    `SMS77 SMS sending failed: ${error.response?.data?.message || error.message}`
                );
            }
            throw new BadRequestException(
                `SMS77 SMS sending failed: ${error.message}`
            );
        }
    }
}
