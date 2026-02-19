import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { DiscordAuthController } from './auth/discord-auth.controller';
import { DiscordAuthService } from './auth/discord-auth.service';
import { DiscordBotService } from './bot/discord-bot.service';
import { DiscordBotController } from './bot/discord-bot.controller';
import { DiscordUser, DiscordGuild } from './discord.models';
import { DiscordService } from './discord.service';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { AdminCredentialsService } from '../utils/admin-credentials.service';
import { DiscordController } from './discord.controller';
import {
    DiscordAnalyticsModel,
    DiscordAnalyticsController,
    DiscordAnalyticsService
} from './analytics';

@Module({
    imports: [
        SequelizeModule.forFeature([
            DiscordUser,
            DiscordGuild,
            DiscordAnalyticsModel
        ]),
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
    controllers: [
        DiscordAuthController,
        DiscordBotController,
        DiscordAnalyticsController,
        DiscordController
    ],
    providers: [
        DiscordAuthService,
        DiscordBotService,
        DiscordService,
        AdminCredentialsService,
        DiscordAnalyticsService
    ],
    exports: []
})
export class DiscordModule {}
