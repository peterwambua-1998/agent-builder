import { forwardRef, Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { GoogleUser } from './google.model';
import { GoogleServices } from './google.services';
import { GoogleAuthNdAuthZ } from './auth/google-auth.service';
import { GmailController } from './gmail/gmail.controller';
import { GmailService, GmailWatchService } from './gmail/services';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule, ConfigService } from '@nestjs/config';
import {
    YoutubeService,
    YoutubePollingService,
    YoutubeAuthService,
    YoutubeCredentialsService,
    YoutubeAnalyticsService
} from './youtube/services';
import { YoutubeCredential, VideoCommentState } from './youtube/models';
import { GoogleAuthController } from './auth/google-auth.controller';
import {
    YoutubeController,
    YouTubeSelfAuth,
    YoutubeAnalyticsController
} from './youtube/controller';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { GoogleSheetsController } from './googleSheets/google-sheets-controller';
import {
    GoogleSheetsAuthService,
    GoogleSheetsService,
    GoogleSheetsDataService,
    GoogleSheetsTabService
} from './googleSheets/services';
import { AdminCredentialsService } from '../utils/admin-credentials.service';
import { GmailUser } from './gmail/gmail.model';
import { ScheduleModule } from '@nestjs/schedule';

@Module({
    imports: [
        ConfigModule,
        SequelizeModule.forFeature([
            GoogleUser,
            GmailUser,
            YoutubeCredential,
            VideoCommentState
        ]),
        ScheduleModule.forRoot(),
        //forwardRef(() => GoogleModule),
        HttpModule,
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
    controllers: [
        GmailController,
        GoogleAuthController,
        YoutubeController,
        YouTubeSelfAuth,
        YoutubeAnalyticsController,
        GoogleSheetsController
    ],
    providers: [
        GoogleServices,
        GoogleAuthNdAuthZ,
        GmailService,
        YoutubeService,
        YoutubeAuthService,
        YoutubePollingService,
        YoutubeCredentialsService,
        YoutubeAnalyticsService,
        GoogleSheetsAuthService,
        GoogleSheetsService,
        GoogleSheetsDataService,
        GoogleSheetsTabService,
        AdminCredentialsService,
        GmailWatchService
    ],
    exports: [YoutubeService]
})
export class GoogleModule {}
