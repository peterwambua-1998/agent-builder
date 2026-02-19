import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { BillingService } from './billing.service';
import { BillingController } from './billing.controller';
import { SubscriberBilling } from '../subscribers/models/subscriber-billing.model';

@Module({
    imports: [SequelizeModule.forFeature([SubscriberBilling])],
    controllers: [BillingController],
    providers: [BillingService],
    exports: [BillingService]
})
export class BillingModule {}
