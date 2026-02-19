import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { SmsProvider } from './entities/sms-provider.entity';
import { SmsLog } from './entities/sms-log.entity';
import { SmsProviderService } from './services/sms-provider.service';
import { SmsGatewayService } from './services/sms-gateway.service';
import { SmsController } from './controllers/sms.controller';
import { AfricasTalkingGateway } from './gateways/africas-talking.gateway';
import { CustomGateway } from './gateways/custom.gateway';
import { Sms77Gateway } from './gateways/sms77.gateway';
import { TwilioGateway } from './gateways/twilio.gateway';
import { SmsGatewayFactory } from './services/sms-gateway.factory';
import { AwsSnsGateway } from './gateways/aws.gateway';

@Module({
    imports: [SequelizeModule.forFeature([SmsProvider, SmsLog])],
    controllers: [SmsController],
    providers: [
        SmsProviderService,
        SmsGatewayService,
        SmsGatewayFactory,
        TwilioGateway,
        AfricasTalkingGateway,
        Sms77Gateway,
        CustomGateway,
        AwsSnsGateway
    ],
    exports: [SmsProviderService, SmsGatewayService]
})
export class SmsModule {}
