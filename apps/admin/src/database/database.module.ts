import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { SequelizeModule } from '@nestjs/sequelize';
import { GeneralSetting } from '../general-settings/models/general-setting.model';
import { Subscriber } from '../subscription/subscribers/models/subscriber.model';
import { SubscriptionPlan } from '../subscription/subscription-plans/models/subscription-plan.model';
import { PlanFeature } from '../subscription/plan-features/models/plan-feature.model';
import { PlanFeatureValue } from '../subscription/plan-features/models/plan-feature-value.model';
import { Subscription } from '../subscription/subscriptions/models/subscription.model';
import { SubscriptionOverride } from '../subscription/subscriptions/models/subscription-override.model';
import { SubscriberTeamMember } from '../subscription/team-members/models/subscriber-team-member.model';
import { SubscriberApiKey } from '../subscription/api-keys/models/subscriber-api-key.model';
import { SubscriberBilling } from '../subscription/subscribers/models/subscriber-billing.model';
import { SubscriberNotificationPreference } from '../subscription/subscribers/models/subscriber-notification-preference.model';
import { SubscriberPreference } from '../subscription/subscribers/models/subscriber-preference.model';
import { SubscriptionPaymentMethod } from '../subscription/payment-methods/models/subscription-payment-method.model';
import { SubscriptionInvoice } from '../subscription/invoices/models/subscription-invoice.model';
import { PaymentTransaction } from '../subscription/payment-methods/models/payment-transaction.model';
import { SubscriptionChange } from '../subscription/subscriptions/models/subscription-change.model';
import { ProjectPermission } from '../subscription/team-members/models/project-permission.model';
import { SubscriberUsageMetric } from '../subscription/usage-metrics/models/subscriber-usage-metric.model';
import { SubscriberAuditLog } from '../subscription/audit-logs/models/subscriber-audit-log.model';
import { TicketCategory } from '../ticketconfiguration/ticket-categories/models/ticket-category.model';
import { TicketField } from '../ticketconfiguration/ticket-fields/models/ticket-field.model';
import { TicketPriority } from '../ticketconfiguration/ticket-priorities/models/ticket-priority.model';
import { TicketStatus } from '../ticketconfiguration/ticket-statuses/models/ticket-status.model';
import { SkillCategory } from '../skillmanagement/skill-categories/models/skill-category.model';
import { SkillType } from '../skillmanagement/skill-types/models/skill-type.model';
import { Skill } from '../skillmanagement/skills/models/skill.model';
import { TrainingRequirement } from '../skillmanagement/training-requirements/models/training-requirement.model';
import { CallCenterSetting } from '../callcenter-settings/models/callcenter-setting.model';
import { ProjectSetting } from '../project-settings/models/project-setting.model';
import {
    SalesShipping,
    SalesTax,
    SalesDiscount,
    POShipping,
    POTax,
    PODiscount
} from '../sales-po-config';
import { QuickSolution } from '../callcenter-settings/quick-solution/entities/quick-solution.entity';

import { Notification } from '../notifications/entities/notification.entity';

@Module({
    imports: [
        SequelizeModule.forRootAsync({
            imports: [ConfigModule],
            useFactory: (configService: ConfigService) => ({
                dialect: 'postgres',
                host: configService.get('ADMIN_DB_HOST'),
                port: configService.get('ADMIN_DB_PORT'),
                username: configService.get('ADMIN_DB_USERNAME'),
                password: configService.get('ADMIN_DB_PASSWORD'),
                database: configService.get('ADMIN_DB_NAME'),
                models: [
                    GeneralSetting,
                    //subscription models can be added here

                    Subscriber,
                    SubscriptionPlan,
                    PlanFeature,
                    PlanFeatureValue,
                    Subscription,
                    SubscriptionOverride,
                    SubscriptionInvoice,
                    SubscriptionPaymentMethod,
                    PaymentTransaction,
                    SubscriptionChange,
                    SubscriberTeamMember,
                    SubscriberApiKey,
                    ProjectPermission,
                    SubscriberBilling,
                    SubscriberUsageMetric,
                    SubscriberNotificationPreference,
                    SubscriberAuditLog,
                    SubscriberPreference,

                    //ticket configuration models
                    TicketStatus,
                    TicketPriority,
                    TicketCategory,
                    TicketField,

                    //skill management models
                    SkillCategory,
                    SkillType,
                    Skill,
                    TrainingRequirement,

                    //callcenter settings models
                    CallCenterSetting,

                    //project settings models
                    ProjectSetting,
                    QuickSolution,

                    SalesShipping,
                    SalesTax,
                    SalesDiscount,
                    POShipping,
                    POTax,
                    PODiscount,
                    Notification
                ],
                autoLoadModels: true,
                synchronize: true,
                logging: false
            }),
            inject: [ConfigService]
        })
    ]
})
export class DatabaseModule {}
