import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { PaystackController } from './paystack.controller';
import { PaystackService } from './paystack.service';
import { Payment } from '../models/payment.model';
import { ClientPaymentMethod } from '../models/client-payment-method.model';
import { PaymentMethod } from '../models/payment-method.model';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { ConfigModule, ConfigService } from '@nestjs/config';

@Module({
    imports: [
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
    controllers: [PaystackController],
    providers: [PaystackService],
    exports: [PaystackService]
})
export class PaystackModule {}
