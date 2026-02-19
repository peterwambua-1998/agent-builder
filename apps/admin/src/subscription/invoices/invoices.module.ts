import { forwardRef, Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { InvoicesService } from './invoices.service';
import { InvoicesController } from './invoices.controller';
import { SubscriptionInvoice } from './models/subscription-invoice.model';
import { SubscriptionsModule } from '../subscriptions/subscriptions.module';

@Module({
    imports: [
        forwardRef(() => SubscriptionsModule),
        SequelizeModule.forFeature([SubscriptionInvoice])
    ],
    controllers: [InvoicesController],
    providers: [InvoicesService],
    exports: [InvoicesService]
})
export class InvoicesModule {}
