import { Module, forwardRef } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { SubscriptionsService } from './subscriptions.service';
import { Subscription } from './models/subscription.model';
import { SubscriptionChange } from './models/subscription-change.model';
import { SubscriptionPlan } from '../subscription-plans/models/subscription-plan.model';
import { SubscriptionsController } from './subscriptions.controller';
import { InvoicesModule } from '../invoices/invoices.module';
import { SubscriptionPlansService } from '../subscription-plans/subscription-plans.service';

@Module({
    imports: [
        SequelizeModule.forFeature([
            Subscription,
            SubscriptionChange,
            SubscriptionPlan
        ]),
        forwardRef(() => InvoicesModule)
    ],
    controllers: [SubscriptionsController],
    providers: [SubscriptionsService, SubscriptionPlansService],
    exports: [SubscriptionsService, SubscriptionPlansService]
})
export class SubscriptionsModule {}
