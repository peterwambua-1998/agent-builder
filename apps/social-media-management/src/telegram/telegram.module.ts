import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { HttpModule } from '@nestjs/axios';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { TelegramMessagesController } from './controller';
import { TelegramAuthService, TelegramMessageService } from './services';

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
    controllers: [TelegramMessagesController],
    providers: [TelegramAuthService, TelegramMessageService],
    exports: []
})
export class TelegramModule {}
