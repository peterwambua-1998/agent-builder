import { Injectable, BadRequestException } from '@nestjs/common';
import { ISmsGateway, SmsGatewayResponse } from './sms-gateway.interface';
import axios from 'axios';

@Injectable()
export class CustomGateway implements ISmsGateway {
    async sendSms(
        phoneNumber: string,
        message: string,
        config: Record<string, any>
    ): Promise<SmsGatewayResponse> {
        try {
            const {
                url,
                method = 'POST',
                headers = {},
                bodyTemplate,
                authType,
                authToken
            } = config;

            if (!url) {
                throw new BadRequestException(
                    'Custom gateway configuration missing: url is required'
                );
            }

            // Build headers
            const requestHeaders: Record<string, string> = { ...headers };

            if (authType === 'bearer' && authToken) {
                requestHeaders['Authorization'] = `Bearer ${authToken}`;
            } else if (authType === 'apikey' && authToken) {
                requestHeaders['X-API-Key'] = authToken;
            }

            // Build request body by replacing placeholders
            let body =
                bodyTemplate ||
                JSON.stringify({
                    phoneNumber: '{{phoneNumber}}',
                    message: '{{message}}'
                });

            body = body
                .replace(/\{\{phoneNumber\}\}/g, phoneNumber)
                .replace(/\{\{message\}\}/g, message);

            // Make request
            const response = await axios({
                method: method.toUpperCase(),
                url,
                headers: requestHeaders,
                data:
                    method.toUpperCase() !== 'GET'
                        ? JSON.parse(body)
                        : undefined,
                params:
                    method.toUpperCase() === 'GET'
                        ? JSON.parse(body)
                        : undefined
            });

            // Extract message ID from response based on config
            const messageIdPath = config.messageIdPath || 'id';
            const messageId =
                this.extractValueFromPath(response.data, messageIdPath) ||
                `CUSTOM_${Date.now()}`;

            return {
                messageId: String(messageId),
                response: response.data
            };
        } catch (error) {
            if (axios.isAxiosError(error)) {
                throw new BadRequestException(
                    `Custom gateway SMS sending failed: ${error.response?.data?.message || error.message}`
                );
            }
            throw new BadRequestException(
                `Custom gateway SMS sending failed: ${error.message}`
            );
        }
    }

    private extractValueFromPath(obj: any, path: string): any {
        const keys = path.split('.');
        let value = obj;

        for (const key of keys) {
            if (value && typeof value === 'object' && key in value) {
                value = value[key];
            } else {
                return null;
            }
        }

        return value;
    }
}
