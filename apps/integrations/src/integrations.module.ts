import { Module } from '@nestjs/common';
import { IntegrationsController } from './integrations.controller';
import { IntegrationsService } from './integrations.service';
import { TelegramModule } from './telegram/telegram.module';
import { DatabaseModule } from './database/database.module';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { HttpModule } from '@nestjs/axios';
import { GoogleModule } from './google/google.module';
import { OutlookModule } from './outlook/outlook.module';
import { LlmModule } from './langchainModels/llm.module';
import { DiscordModule } from './discord/discord.module';
import { SlackModule } from './slack/slack.module';
import { TikTokModule } from './tiktok/tiktok.module';
import { IntergrationsHealthController } from './intergrations-health.controller';
import { SequelizeModule } from '@nestjs/sequelize';
import { ServiceDowntime } from 'apps/api-gateway/src/health-monitor/service-downtime.model';
import { TelegramModels } from './telegram/telegram.model';
import { OutlookSubscriber, OutlookUser } from './outlook/models';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { SmsModule } from './sms/sms.module';
import { MicroserviceLoggingModule } from '@app/common/logging/microservice-logging.module';

@Module({
    imports: [
        ConfigModule.forRoot({
            envFilePath: '.env',
            isGlobal: true
        }),
        ClientsModule.register([
            {
                name: 'CATALOG_SERVICE',
                transport: Transport.TCP,
                options: {
                    host: process.env.CATALOG_SERVICE_HOST || 'localhost',
                    port: parseInt(
                        process.env.CATALOG_SERVICE_PORT || '3004',
                        10
                    )
                }
            }
        ]),

        DatabaseModule,
        MicroserviceLoggingModule,
        TelegramModule,
        HttpModule,
        GoogleModule,
        OutlookModule,
        DiscordModule,
        LlmModule,
        SlackModule,
        TikTokModule,
        SmsModule,

        SequelizeModule.forFeature([
            TelegramModels,
            OutlookUser,
            OutlookSubscriber
        ])
    ],
    controllers: [IntegrationsController, IntergrationsHealthController],
    providers: [
        IntegrationsService
        //GoogleBusinessReviewsService,
    ]
})
export class IntegrationsModule {}
