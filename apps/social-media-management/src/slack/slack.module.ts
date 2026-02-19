import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { SlackAnalyticsController, SlackMessageController } from './controller';
import {
    SlackAnalyticsService,
    SlackAuthService,
    SlackMessageService
} from './services';

@Module({
    imports: [
        ConfigModule,
        HttpModule,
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
    controllers: [SlackAnalyticsController, SlackMessageController],
    providers: [SlackAnalyticsService, SlackMessageService, SlackAuthService],
    exports: [SlackAnalyticsService, SlackAuthService]
})
export class SlackModule {}
