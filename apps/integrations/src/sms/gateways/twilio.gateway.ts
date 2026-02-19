import { Injectable, BadRequestException } from '@nestjs/common';
import { ISmsGateway, SmsGatewayResponse } from './sms-gateway.interface';
const twilio = require('twilio'); // always callable

@Injectable()
export class TwilioGateway implements ISmsGateway {
    async sendSms(
        phoneNumber: string,
        message: string,
        config: Record<string, any>
    ): Promise<SmsGatewayResponse> {
        try {
            const { accountSid, authToken, fromNumber } = config;

            if (!accountSid || !authToken || !fromNumber) {
                throw new BadRequestException(
                    'Twilio configuration incomplete: accountSid, authToken, and fromNumber required.'
                );
            }

            if (!phoneNumber.startsWith('+')) {
                throw new BadRequestException(
                    'Recipient phone number must be in E.164 format (e.g., +2547XXXXXXXX).'
                );
            }

            const client = twilio(accountSid, authToken);

            const result = await client.messages.create({
                body: message,
                from: fromNumber,
                to: phoneNumber
            });

            return {
                messageId: result.sid,
                response: {
                    status: result.status,
                    dateCreated: result.dateCreated,
                    dateSent: result.dateSent,
                    direction: result.direction,
                    price: result.price,
                    priceUnit: result.priceUnit
                }
            };
        } catch (error: any) {
            let hint = '';
            if (
                error.message.includes(
                    'cannot be sent with the current combination'
                )
            ) {
                hint =
                    ' Check that "From" is Twilio SMS-capable and verified, and "To" is valid and verified if on a trial account.';
            }
            throw new BadRequestException(
                `Twilio SMS sending failed: ${error.message}${hint}`
            );
        }
    }
}
