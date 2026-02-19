import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { SequelizeModule } from '@nestjs/sequelize';
import { Payment } from '../models/payment.model';
import { ClientPaymentMethod } from '../models/client-payment-method.model';
import { PaymentMethod } from '../models/payment-method.model';

@Module({
    imports: [
        SequelizeModule.forRootAsync({
            imports: [ConfigModule],
            useFactory: (configService: ConfigService) => {
                const config = {
                    dialect: 'postgres' as const,
                    host: configService.get('PAYMENTS_DB_HOST'),
                    port: configService.get('PAYMENTS_DB_PORT'),
                    username: configService.get('PAYMENTS_DB_USERNAME'),
                    password: configService.get('PAYMENTS_DB_PASSWORD'),
                    database: configService.get('PAYMENTS_DB_NAME'),
                    models: [Payment, ClientPaymentMethod, PaymentMethod],
                    autoLoadModels: true,
                    synchronize: true,
                    logging: false
                };

                console.log({
                    host: config.host,
                    port: config.port,
                    username: config.username,
                    database: config.database,
                    modelsCount: config.models.length
                });
                return config;
            },
            inject: [ConfigService]
        })
    ],
    exports: [SequelizeModule]
})
export class DatabaseModule {}
