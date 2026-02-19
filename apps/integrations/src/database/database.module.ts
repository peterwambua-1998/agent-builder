import { TelegramModels } from '../telegram/telegram.model';
import { Module } from '@nestjs/common';
import {
    SequelizeModule,
    type SequelizeModuleOptions
} from '@nestjs/sequelize';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { OutlookSubscriber, OutlookUser } from '../outlook/models';

@Module({
    imports: [
        SequelizeModule.forRootAsync({
            imports: [ConfigModule],
            useFactory: async (
                configService: ConfigService
            ): Promise<SequelizeModuleOptions> => {
                const config = {
                    dialect: 'postgres' as const,
                    host: configService.get('INTEGRATIONS_DB_HOST'),
                    port: configService.get('INTEGRATIONS_DB_PORT'),
                    username: configService.get('INTEGRATIONS_DB_USERNAME'),
                    password: configService.get('INTEGRATIONS_DB_PASSWORD'),
                    database: configService.get('INTEGRATIONS_DB_NAME'),
                    models: [TelegramModels, OutlookUser, OutlookSubscriber],
                    autoLoadModels: true,
                    synchronize: true,
                    alter: true,
                    logging: false,
                    define: {
                        timestamps: true
                    },
                    pool: {
                        max: 5,
                        min: 0,
                        acquire: 30000,
                        idle: 10000
                    }
                };

                return config;
            },
            inject: [ConfigService]
        })
    ],
    exports: [SequelizeModule]
})
export class DatabaseModule {}
