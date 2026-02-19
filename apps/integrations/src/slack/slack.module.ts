import { Logger, Module, OnModuleInit } from '@nestjs/common';
import { SlackAuthController } from './auth/slack-auth.controller';
import { SlackAuthService } from './auth/slack-auth.service';
import { SlackUser } from './slack.model';
import { SequelizeModule } from '@nestjs/sequelize';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { SlackServices, SlackAnalyticsService } from './services';
import { SlackController, SlackAnalyticsController } from './controller';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { AdminCredentialsService } from '../utils/admin-credentials.service';

@Module({
    imports: [
        SequelizeModule.forFeature([SlackUser]),
        HttpModule,
        ConfigModule,
        ClientsModule.registerAsync([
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
            }
        ])
    ],
    providers: [
        SlackAuthService,
        SlackServices,
        AdminCredentialsService,
        SlackAnalyticsService
    ],
    controllers: [
        SlackAuthController,
        SlackController,
        SlackAnalyticsController
    ]
})
export class SlackModule {}
