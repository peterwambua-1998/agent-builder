import { Injectable, BadRequestException } from '@nestjs/common';
import { ISmsGateway, SmsGatewayResponse } from './sms-gateway.interface';
import { SNSClient, PublishCommand } from '@aws-sdk/client-sns';

@Injectable()
export class AwsSnsGateway implements ISmsGateway {
    async sendSms(
        phoneNumber: string,
        message: string,
        config: Record<string, any> // Config from DB
    ): Promise<SmsGatewayResponse> {
        try {
            // Use provided config or fall back to dummy/test values
            const accessKeyId = config.api_key || 'DUMMY_ACCESS_KEY';
            const secretAccessKey = config.api_secret || 'DUMMY_SECRET_KEY';
            const region = config.region || 'us-east-1';
            const senderId = config.sender_id || 'TEST';

            if (!phoneNumber.startsWith('+')) {
                throw new BadRequestException(
                    'Recipient phone number must be in E.164 format (e.g., +2547XXXXXXXX).'
                );
            }

            const client = new SNSClient({
                region,
                credentials: { accessKeyId, secretAccessKey }
            });

            const command = new PublishCommand({
                Message: message,
                PhoneNumber: phoneNumber,
                MessageAttributes: senderId
                    ? {
                          'AWS.SNS.SMS.SenderID': {
                              DataType: 'String',
                              StringValue: senderId
                          }
                      }
                    : undefined
            });

            const result = await client.send(command);
            const messageId = result.MessageId || 'DUMMY_MESSAGE_ID';

            return {
                messageId,
                response: {
                    status: 'SENT',
                    messageId
                }
            };
        } catch (error: any) {
            let hint = '';
            if (error.message.includes('is not valid')) {
                hint =
                    ' Ensure the phone number is in E.164 format and your AWS credentials have SMS permissions.';
            }
            throw new BadRequestException(
                `AWS SNS SMS sending failed: ${error.message}${hint}`
            );
        }
    }
}
