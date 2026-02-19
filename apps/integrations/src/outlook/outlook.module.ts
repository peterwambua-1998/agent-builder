import { forwardRef, Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { OutlookUser, OutlookSubscriber } from './models';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule, ConfigService } from '@nestjs/config';
import {
    OutlookAuthService,
    OutlookMailService,
    OutlookSubscriptionService
} from './services';
import { OutlookAuthController } from './outlook-auth.controller';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { AdminCredentialsService } from '../utils/admin-credentials.service';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ScheduleModule } from '@nestjs/schedule';

@Module({
    imports: [
        EventEmitterModule.forRoot(),
        SequelizeModule.forFeature([OutlookUser, OutlookSubscriber]),
        //forwardRef(() => OutlookModule),
        ScheduleModule.forRoot(),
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
    controllers: [OutlookAuthController],
    providers: [
        OutlookAuthService,
        AdminCredentialsService,
        OutlookMailService,
        OutlookSubscriptionService
    ],
    exports: []
})
export class OutlookModule {}
