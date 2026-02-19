import { Subscription } from './subscriptions/models/subscription.model';
import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { DatabaseModule } from '../database/database.module';
import { ConfigModule } from '@nestjs/config';
import { SubscribersModule } from './subscribers/subscribers.module';
import { SubscriptionPlansModule } from './subscription-plans/subscription-plans.module';
import { PlanFeaturesModule } from './plan-features/plan-features.module';
import { SubscriptionsModule } from './subscriptions/subscriptions.module';
import { InvoicesModule } from './invoices/invoices.module';
import { PaymentMethodsModule } from './payment-methods/payment-methods.module';
import { TeamMembersModule } from './team-members/team-members.module';
import { UsageMetricsModule } from './usage-metrics/usage-metrics.module';
import { ApiKeysModule } from './api-keys/api-keys.module';
import { AuditLogsModule } from './audit-logs/audit-logs.module';
import { BillingModule } from './billing/billing.module';
import { PreferencesModule } from './preferences/preferences.module';

@Module({
    imports: [
        ConfigModule.forRoot({ envFilePath: '.env' }),
        DatabaseModule,
        SubscribersModule,
        SubscriptionPlansModule,
        PlanFeaturesModule,
        SubscriptionsModule,
        InvoicesModule,
        PaymentMethodsModule,
        TeamMembersModule,
        ApiKeysModule,
        UsageMetricsModule,
        AuditLogsModule,
        BillingModule,
        PreferencesModule
        // SequelizeModule.forFeature([GeneralSetting]),
        // AuthModule,
    ]
    //   controllers: [GeneralSettingsController],
    //   providers: [GeneralSettingsService],
    //   exports: [GeneralSettingsService],
})
export class SubscriptionModule {}
