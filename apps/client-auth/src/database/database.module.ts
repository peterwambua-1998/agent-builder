import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ClientVerificationCode } from '../models/verification-code.model';
import { ClientSession } from '../models/client-session.model';

@Module({
    imports: [
        SequelizeModule.forRootAsync({
            imports: [ConfigModule],
            useFactory: (configService: ConfigService) => {
                const d = {
                    dialect: 'postgres',
                    host: configService.get('CLIENT_AUTH_DB_HOST'),
                    port: configService.get<number>('CLIENT_AUTH_DB_PORT'),
                    username: configService.get('CLIENT_AUTH_DB_USER'),
                    password: configService.get('CLIENT_AUTH_DB_PASSWORD'),
                    database: configService.get('CLIENT_AUTH_DB_NAME'),
                    models: [ClientVerificationCode, ClientSession],
                    autoLoadModels: true,
                    synchronize: true,
                    logging: false
                } as any;

                return d;
            },
            inject: [ConfigService]
        })
    ]
})
export class DatabaseModule {}
