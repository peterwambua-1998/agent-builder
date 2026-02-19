import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { SubscriptionPlansService } from './subscription-plans.service';
import { SubscriptionPlansController } from './subscription-plans.controller';
import { SubscriptionPlan } from './models/subscription-plan.model';
import { PlanFeatureValue } from '../plan-features/models/plan-feature-value.model';

@Module({
    imports: [SequelizeModule.forFeature([SubscriptionPlan, PlanFeatureValue])],
    controllers: [SubscriptionPlansController],
    providers: [SubscriptionPlansService],
    exports: [SubscriptionPlansService]
})
export class SubscriptionPlansModule {}
