import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { PaypalController } from './paypal.controller';
import { PaypalService } from './paypal.service';
import { Payment } from '../models/payment.model';
import { ClientPaymentMethod } from '../models/client-payment-method.model';
import { PaymentMethod } from '../models/payment-method.model';
import { PaypalClient } from './paypal';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';

@Module({
    imports: [
        ConfigModule, // <-- add this if not already globally available
        SequelizeModule.forFeature([
            Payment,
            ClientPaymentMethod,
            PaymentMethod
        ]),
        ClientsModule.registerAsync([
            {
                name: 'ORDERS_SERVICE',
                imports: [ConfigModule],
                useFactory: (configService: ConfigService) => ({
                    transport: Transport.TCP,
                    options: {
                        host:
                            configService.get('ORDERS_SERVICE_HOST') ||
                            'localhost',
                        port: configService.get('ORDERS_SERVICE_PORT') || 3003
                    }
                }),
                inject: [ConfigService]
            }
        ])
    ],
    controllers: [PaypalController],
    providers: [
        PaypalService,
        {
            provide: 'PaypalClientConfig',
            useFactory: (configService: ConfigService) => ({
                clientId: configService.get<string>('PAYPAL_CLIENT_ID'),
                clientSecret: configService.get<string>('PAYPAL_CLIENT_SECRET'),
                webhookId: configService.get<string>('PAYPAL_WEBHOOK_ID'),
                environment: configService.get<string>(
                    'PAYPAL_ENVIRONMENT',
                    'sandbox'
                )
            }),
            inject: [ConfigService]
        },
        {
            provide: PaypalClient,
            useClass: PaypalClient
        }
    ],
    exports: [PaypalService]
})
export class PaypalModule {}
