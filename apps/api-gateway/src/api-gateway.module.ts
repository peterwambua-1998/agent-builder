import { Module } from '@nestjs/common';
import { AuthGatewayController } from './auth.gateway.controller';
import { CrmGatewayController } from './crm.gateway.controller';
import { AgentsGatewayController } from './agents.gateway.controller';
import { IntegrationsGatewayController } from './integrations.gateway.controller';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { ProjectGatewayController } from './project-gateway.controller';
import { OrdersGatewayController } from './orders.gateway.controller';
import { InventoryGatewayController } from './inventory.gateway.controller';
import { CatalogGatewayController } from './catalog.gateway.controller';
import { PaymentsGatewayController } from './payments.gateway.controller';
import { KnowledgeBaseGatewayController } from './knowledge.gateway.contoller';
import { AdminGatewayController } from './admin.gateway.controller';
import { WorkShiftsGatewayController } from './workshifts.gateway.controller';
import { PosGatewayController } from './pos-gateway.controller';
import { LeadsGatewayController } from './leads-gateway.controller';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';

import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';

import { AppService } from './health-monitor/health-setup.service';
import { ScheduleModule } from '@nestjs/schedule';
import { HealthMonitorModule } from './health-monitor/health-monitor.module';
import { WoocommerceGatewayController } from './woocommerce-gateway.controller';
import { TicketsServiceController } from './ticket.gateway.controller';
import { CommerceGatewayController } from './commerce.gateway.controller';
import { SocialMediaGatewayController } from './social-media.gateway.controller';
import { POSalesGatewayController } from './po-sales.gateway.controller';
import { CallCenterGatewayController } from './call-center-gateway.controller';
import { ClientAuthGatewayController } from './client-auth.gateway.controller';
import { ClientOrdersGatewayController } from './client-orders.gateway.controller';
import { ClientJwtAuthGuard } from './guards/client-jwt-auth.guard';
import { NotificationsGatewayController } from './notifications-gateway.controller';
import { RedisJobSubscriber } from './redis.subscriber';
import { JobStatusGateway } from './job-status.gateway';
import { AgentsPublicGatewayController } from './agents-public.gateway.controller';
import { SmsHttpController } from './sms-http.controller';
import { GoogleStrategy } from 'apps/auth/src/strategies/google.strategy';
import { McpModule } from '@rekog/mcp-nest';
import { TicketsTools } from './mcpServer/ticket.tools';
import { PaymentsWebSocketGateway } from './gateways/payments-websocket.gateway';
import { EventEmitterModule } from '@nestjs/event-emitter';
// import { LoggingModule } from './loggging/logs.module';


@Module({
    imports: [
        ConfigModule.forRoot({
            isGlobal: true,
            envFilePath: '.env'
        }),
        EventEmitterModule.forRoot(),
        McpModule.forRoot({
      name: 'my-mcp-server',
      version: '1.0.0',
    }),

        ServeStaticModule.forRoot({
            rootPath: join(__dirname, '..', 'uploads'),
            serveRoot: '/uploads'
        }),
        // 5 requests per sec
        ThrottlerModule.forRoot([
            {
                ttl: 10000, // time window in seconds
                limit: 50 // default limit for all routes
            }
        ]),

        ClientsModule.registerAsync([
            {
                name: 'AUTH_SERVICE',
                imports: [ConfigModule],
                useFactory: (configService: ConfigService) => ({
                    transport: Transport.TCP,
                    options: {
                        host: configService.get('AUTH_SERVICE_HOST'),
                        port: configService.get('AUTH_SERVICE_PORT') // 3001
                    }
                }),
                inject: [ConfigService]
            },
            {
                name: 'USER_SERVICE',
                imports: [ConfigModule],
                useFactory: (configService: ConfigService) => ({
                    transport: Transport.TCP,
                    options: {
                        host: configService.get('USER_SERVICE_HOST'),
                        port: configService.get('USER_SERVICE_PORT') // 3002
                    }
                }),
                inject: [ConfigService]
            },
            {
                name: 'CRM_SERVICE',
                imports: [ConfigModule],
                useFactory: (configService: ConfigService) => ({
                    transport: Transport.TCP,
                    options: {
                        host: configService.get('CRM_SERVICE_HOST'),
                        port: configService.get('CRM_SERVICE_PORT') //3003
                    }
                }),
                inject: [ConfigService]
            },
            {
                name: 'CATALOG_SERVICE',
                imports: [ConfigModule],
                useFactory: (configService: ConfigService) => ({
                    transport: Transport.TCP,
                    options: {
                        host: configService.get('CATALOG_SERVICE_HOST'),
                        port: configService.get('CATALOG_SERVICE_PORT') // 3004
                    }
                }),
                inject: [ConfigService]
            },
            {
                name: 'KNOWLEDGE_BASE_SERVICE',
                imports: [ConfigModule],
                useFactory: (configService: ConfigService) => ({
                    transport: Transport.TCP,
                    options: {
                        host: configService.get('KNOWLEDGE_BASE_SERVICE_HOST'),
                        port: configService.get('KNOWLEDGE_BASE_SERVICE_PORT') // 3005
                    }
                }),
                inject: [ConfigService]
            },
            {
                name: 'PROJECT_SERVICE',
                imports: [ConfigModule],
                useFactory: (configService: ConfigService) => ({
                    transport: Transport.TCP,
                    options: {
                        host: configService.get('PROJECT_SERVICE_HOST'),
                        port: configService.get('PROJECT_SERVICE_PORT') // 3006
                    }
                }),
                inject: [ConfigService]
            },
            {
                name: 'AGENTS_SERVICE',
                imports: [ConfigModule],
                useFactory: (configService: ConfigService) => ({
                    transport: Transport.TCP,
                    options: {
                        host: configService.get('AGENTS_SERVICE_HOST'),
                        port: configService.get('AGENTS_SERVICE_PORT') // 3007
                    }
                }),
                inject: [ConfigService]
            },
            {
                name: 'INTEGRATIONS_SERVICE',
                imports: [ConfigModule],
                useFactory: (configService: ConfigService) => ({
                    transport: Transport.TCP,
                    options: {
                        host: configService.get('INTEGRATIONS_SERVICE_HOST'),
                        port: configService.get('INTEGRATIONS_SERVICE_PORT') // 3008
                    }
                }),
                inject: [ConfigService]
            },
            {
                name: 'ORDERS_SERVICE',
                imports: [ConfigModule],
                useFactory: (configService: ConfigService) => ({
                    transport: Transport.TCP,
                    options: {
                        host: configService.get('ORDERS_SERVICE_HOST'),
                        port: configService.get('ORDERS_SERVICE_PORT') // 3010
                    }
                }),
                inject: [ConfigService]
            },
            {
                name: 'INVENTORY_SERVICE',
                imports: [ConfigModule],
                useFactory: (configService: ConfigService) => ({
                    transport: Transport.TCP,
                    options: {
                        host: configService.get('INVENTORY_SERVICE_HOST'),
                        port: configService.get('INVENTORY_SERVICE_PORT') // 3009
                    }
                }),
                inject: [ConfigService]
            },
            {
                name: 'PAYMENTS_SERVICE',
                imports: [ConfigModule],
                useFactory: (configService: ConfigService) => ({
                    transport: Transport.TCP,
                    options: {
                        host: configService.get('PAYMENTS_SERVICE_HOST'),
                        port: configService.get('PAYMENTS_SERVICE_PORT') // 3011
                    }
                }),
                inject: [ConfigService]
            },
            {
                name: 'ADMIN_SERVICE',
                imports: [ConfigModule],
                useFactory: (configService: ConfigService) => ({
                    transport: Transport.TCP,
                    options: {
                        host: configService.get('ADMIN_SERVICE_HOST'),
                        port: configService.get('ADMIN_SERVICE_PORT') // 3012
                    }
                }),
                inject: [ConfigService]
            },
            {
                name: 'WORKSHIFTS_SERVICE',
                imports: [ConfigModule],
                useFactory: (configService: ConfigService) => ({
                    transport: Transport.TCP,
                    options: {
                        host: configService.get('WORKSHIFTS_SERVICE_HOST'),
                        port: configService.get('WORKSHIFTS_SERVICE_PORT') // 3013
                    }
                }),
                inject: [ConfigService]
            },
            {
                name: 'POS_SERVICE',
                imports: [ConfigModule],
                useFactory: (configService: ConfigService) => ({
                    transport: Transport.TCP,
                    options: {
                        host: configService.get('POS_SERVICE_HOST'),
                        port: configService.get('POS_SERVICE_PORT') // 3014
                    }
                }),
                inject: [ConfigService]
            },
            {
                name: 'SOCIAL_MEDIA_MGT_SERVICE',
                imports: [ConfigModule],
                useFactory: (configService: ConfigService) => ({
                    transport: Transport.TCP,
                    options: {
                        host:
                            configService.get('SOCIAL_MEDIA_SERVICE_HOST') ||
                            'localhost',
                        port:
                            configService.get('SOCIAL_MEDIA_SERVICE_PORT') ||
                            3003
                    }
                }),
                inject: [ConfigService]
            },
            {
                name: 'COMMERCE_SERVICE',
                imports: [ConfigModule],
                useFactory: (configService: ConfigService) => ({
                    transport: Transport.TCP,
                    options: {
                        host:
                            configService.get('COMMERCE_SERVICE_HOST') ||
                            'localhost',
                        port: configService.get('COMMERCE_SERVICE_PORT') || 3016
                    }
                }),
                inject: [ConfigService]
            },
            {
                name: 'TICKET_SERVICE',
                imports: [ConfigModule],
                useFactory: (configService: ConfigService) => ({
                    transport: Transport.TCP,
                    options: {
                        host:
                            configService.get('TICKET_SERVICE_HOST') ||
                            'localhost',
                        port: configService.get('TICKET_SERVICE_PORT') || 3017
                    }
                }),
                inject: [ConfigService]
            },
            {
                name: 'CLIENT_AUTH_SERVICE',
                imports: [ConfigModule],
                useFactory: (configService: ConfigService) => ({
                    transport: Transport.TCP,
                    options: {
                        host:
                            configService.get('CLIENT_AUTH_SERVICE_HOST') ||
                            'localhost',
                        port:
                            configService.get('CLIENT_AUTH_SERVICE_PORT') ||
                            3018
                    }
                }),
                inject: [ConfigService]
            }
        ]),

        ScheduleModule.forRoot(),
        HealthMonitorModule,
        // LoggingModule
    ],
    controllers: [
        AuthGatewayController,
        CrmGatewayController,
        ProjectGatewayController,
        AgentsGatewayController,
        IntegrationsGatewayController,
        OrdersGatewayController,
        InventoryGatewayController,
        CatalogGatewayController,
        PaymentsGatewayController,
        KnowledgeBaseGatewayController,
        AdminGatewayController,
        WorkShiftsGatewayController,
        PosGatewayController,
        LeadsGatewayController,
        SocialMediaGatewayController,
        WoocommerceGatewayController,
        TicketsServiceController,
        WoocommerceGatewayController,
        CommerceGatewayController,
        POSalesGatewayController,
        CallCenterGatewayController,
        ClientAuthGatewayController,
        ClientOrdersGatewayController,
        NotificationsGatewayController,
        AgentsPublicGatewayController,
        SmsHttpController
    ],
    providers: [
        JwtAuthGuard,
        ClientJwtAuthGuard,
        AppService,
        RedisJobSubscriber,
        JobStatusGateway,
        GoogleStrategy,
        PaymentsWebSocketGateway,
        {
            provide: APP_GUARD,
            useClass: ThrottlerGuard // enables rate limiting in this gateway
        },
        TicketsTools
    ]
})
export class ApiGatewayModule {}
