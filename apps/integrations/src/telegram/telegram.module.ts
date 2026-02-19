import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { TelegramController } from './telegram.controller';
import {
    TelegramClientService,
    TelegramEventService,
    TelegramMessageService,
    TelegramSessionService
} from './services';
import { TelegramModels } from './telegram.model';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { HttpModule } from '@nestjs/axios'; // Add this import
import { AdminCredentialsService } from '../utils/admin-credentials.service';
import { EventEmitterModule } from '@nestjs/event-emitter';

@Module({
    imports: [
        HttpModule,
        EventEmitterModule.forRoot(),
        SequelizeModule.forFeature([TelegramModels]),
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
    controllers: [TelegramController],
    providers: [
        AdminCredentialsService,
        TelegramClientService,
        TelegramEventService,
        TelegramMessageService,
        TelegramSessionService
    ]
})
export class TelegramModule {}
