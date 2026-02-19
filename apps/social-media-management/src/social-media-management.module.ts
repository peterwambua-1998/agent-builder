import { Module } from '@nestjs/common';
import { SocialMediaManagementController } from './social-media-management.controller';
import { SocialMediaManagementService } from './social-media-management.service';
import { TikTokModule } from './tiktok/tiktok-module';
import { SlackModule } from './slack/slack.module';
import { ScheduleEventModule } from './scheduleEvent/schedule-event.module';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { ScheduleModule } from '@nestjs/schedule';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { DatabaseModule } from './database/database.module';
import { GoogleModule } from './google/google.module';
import { SocialMediaHealthController } from './social-medial-health.controller';
import { OutlookModule } from 'apps/integrations/src/outlook/outlook.module';
import { MicroserviceLoggingModule } from '@app/common/logging/microservice-logging.module';

@Module({
    imports: [
        ConfigModule.forRoot({
            isGlobal: true,
            envFilePath: ['.env', '.env.local']
        }),
        DatabaseModule,
        MicroserviceLoggingModule,
        EventEmitterModule.forRoot(),
        ScheduleModule.forRoot(),
        ClientsModule.registerAsync([
            {
                name: 'AUTH_SERVICE',
                imports: [ConfigModule],
                useFactory: (configService: ConfigService) => ({
                    transport: Transport.TCP,
                    options: {
                        host:
                            configService.get('AUTH_SERVICE_HOST') ||
                            'localhost',
                        port: configService.get('AUTH_SERVICE_PORT') || 3001
                    }
                }),
                inject: [ConfigService]
            }
        ]),
        TikTokModule,
        GoogleModule,
        ScheduleEventModule,
        SlackModule,
        OutlookModule
    ],
    controllers: [SocialMediaManagementController, SocialMediaHealthController],
    providers: [SocialMediaManagementService]
})
export class SocialMediaManagementModule {}
