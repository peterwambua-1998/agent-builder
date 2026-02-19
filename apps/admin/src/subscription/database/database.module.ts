import { Module } from '@nestjs/common';
import {
    SequelizeModule,
    type SequelizeModuleOptions
} from '@nestjs/sequelize';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { DatabaseSyncService } from './database-sync.service';

// Import all models
import { Subscriber } from '../subscribers/models/subscriber.model';
import { SubscriptionPlan } from '../subscription-plans/models/subscription-plan.model';
import { PlanFeature } from '../plan-features/models/plan-feature.model';
import { PlanFeatureValue } from '../plan-features/models/plan-feature-value.model';
import { Subscription } from '../subscriptions/models/subscription.model';
import { SubscriptionOverride } from '../subscriptions/models/subscription-override.model';
import { SubscriptionInvoice } from '../invoices/models/subscription-invoice.model';
import { SubscriptionPaymentMethod } from '../payment-methods/models/subscription-payment-method.model';
import { PaymentTransaction } from '../payment-methods/models/payment-transaction.model';
import { SubscriptionChange } from '../subscriptions/models/subscription-change.model';
import { SubscriberTeamMember } from '../team-members/models/subscriber-team-member.model';
import { SubscriberApiKey } from '../api-keys/models/subscriber-api-key.model';
import { ProjectPermission } from '../team-members/models/project-permission.model';
import { SubscriberBilling } from '../subscribers/models/subscriber-billing.model';
import { SubscriberUsageMetric } from '../usage-metrics/models/subscriber-usage-metric.model';
import { SubscriberNotificationPreference } from '../subscribers/models/subscriber-notification-preference.model';
import { SubscriberAuditLog } from '../audit-logs/models/subscriber-audit-log.model';
import { SubscriberPreference } from '../subscribers/models/subscriber-preference.model';

@Module({
    imports: [
        SequelizeModule.forRootAsync({
            imports: [ConfigModule],
            useFactory: async (
                configService: ConfigService
            ): Promise<SequelizeModuleOptions> => {
                const config: SequelizeModuleOptions = {
                    dialect: 'postgres',
                    host: configService.get('DB_HOST', 'localhost'),
                    port: configService.get('DB_PORT', 5432),
                    username: configService.get('DB_USERNAME', 'jpgua'),
                    password: configService.get('DB_PASSWORD', '12345678'),
                    database: configService.get('DB_NAME', 'subscription_db'),
                    models: [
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
                        SubscriberPreference
                    ],
                    autoLoadModels: true,
                    synchronize: true, // Development only; use migrations in production
                    logging:
                        configService.get('NODE_ENV') === 'development'
                            ? (sql: string) => {
                                  console.log('SQL Query:', sql);
                                  return true;
                              }
                            : false,
                    define: {
                        timestamps: true,
                        underscored: false,
                        paranoid: false
                    },
                    pool: {
                        max: 5,
                        min: 0,
                        acquire: 30000,
                        idle: 10000
                    },
                    retry: {
                        match: [
                            /ETIMEDOUT/,
                            /EHOSTUNREACH/,
                            /ECONNRESET/,
                            /ECONNREFUSED/,
                            /ESOCKETTIMEDOUT/,
                            /EPIPE/,
                            /EAI_AGAIN/,
                            /SequelizeConnectionError/,
                            /SequelizeConnectionRefusedError/,
                            /SequelizeHostNotFoundError/,
                            /SequelizeHostNotReachableError/,
                            /SequelizeInvalidConnectionError/,
                            /SequelizeConnectionTimedOutError/
                        ],
                        max: 3
                    }
                };

                console.log('Database Config:', {
                    host: config.host,
                    port: config.port,
                    username: config.username,
                    database: config.database,
                    modelsCount: config.models?.length
                });

                return config;
            },
            inject: [ConfigService]
        })
    ],
    providers: [DatabaseSyncService],
    exports: [SequelizeModule, DatabaseSyncService]
})
export class DatabaseModule {}
