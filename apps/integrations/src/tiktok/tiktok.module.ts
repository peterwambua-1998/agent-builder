import { TikTokAuthController, TikTokVideoController } from './controllers';
import {
    TikTokAuthService,
    TikTokUserService,
    TikTokVideoService
} from './services';
import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { TikTokUser } from './models';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { HttpModule } from '@nestjs/axios'; // Add this import
import { AdminCredentialsService } from '../utils/admin-credentials.service';

@Module({
    imports: [
        HttpModule, // Add this to provide HttpService
        SequelizeModule.forFeature([TikTokUser]),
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
    controllers: [TikTokAuthController, TikTokVideoController],
    providers: [
        TikTokAuthService,
        TikTokUserService,
        TikTokVideoService,
        AdminCredentialsService
    ],
    exports: [TikTokAuthService, TikTokVideoService]
})
export class TikTokModule {}
