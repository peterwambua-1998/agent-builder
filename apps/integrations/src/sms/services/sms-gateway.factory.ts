import { Injectable, BadRequestException } from '@nestjs/common';
import { SMSProviderType } from '../entities/sms-provider.entity';
import { ISmsGateway } from '../gateways/sms-gateway.interface';
import { TwilioGateway } from '../gateways/twilio.gateway';
import { AfricasTalkingGateway } from '../gateways/africas-talking.gateway';
import { Sms77Gateway } from '../gateways/sms77.gateway';
import { CustomGateway } from '../gateways/custom.gateway';
import { AwsSnsGateway } from '../gateways/aws.gateway';

@Injectable()
export class SmsGatewayFactory {
    constructor(
        private twilioGateway: TwilioGateway,
        private africasTalkingGateway: AfricasTalkingGateway,
        private awssns: AwsSnsGateway,
        private sms77Gateway: Sms77Gateway,
        private customGateway: CustomGateway
    ) {}

    getGateway(type: SMSProviderType): ISmsGateway {
        switch (type) {
            case SMSProviderType.TWILIO:
                return this.twilioGateway;
            case SMSProviderType.AFRICAS_TALKING:
                return this.africasTalkingGateway;
            case SMSProviderType.AWS_SNS:
                return this.awssns;
            //   case SMSProviderType.CUSTOM:
            //     return this.customGateway;
            default:
                throw new BadRequestException(
                    `Unsupported SMS provider type: ${type}`
                );
        }
    }
}
