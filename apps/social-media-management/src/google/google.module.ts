import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { Transport } from '@nestjs/microservices';
import { ClientsModule } from '@nestjs/microservices';
import {
    YoutubeAnalyticsController,
    YoutubeVideoController,
    YoutubeCommentController
} from './youtube/controller';
import {
    YoutubeAnalyticsService,
    YoutubeVideoService,
    YoutubeStatsService,
    YoutubeCommentService,
    YouTubeMentionsService
} from './youtube/services';
import { GoogleAuthService } from './google-auth.service';
import { GmailService } from './gmail/services/gmail.service';
import { RedisModule } from '../redis.module';
import { DatabaseModule } from '../database/database.module';
import { SequelizeModule } from '@nestjs/sequelize';
import { Mention, Comment } from './youtube/models';

@Module({
    imports: [
        ConfigModule,
        RedisModule,
        DatabaseModule,
        HttpModule,
        SequelizeModule.forFeature([Comment, Mention]),
        ClientsModule.registerAsync([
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
            }
        ])
    ],
    controllers: [
        YoutubeAnalyticsController,
        YoutubeVideoController,
        YoutubeCommentController
    ],
    providers: [
        YoutubeAnalyticsService,
        YoutubeVideoService,
        YoutubeStatsService,
        YoutubeCommentService,
        YouTubeMentionsService,
        GoogleAuthService,
        GmailService
    ],
    exports: [
        YoutubeVideoService,
        YoutubeStatsService,
        YoutubeCommentService,
        GoogleAuthService,
        GmailService
    ]
})
export class GoogleModule {}
