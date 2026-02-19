import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';
import { MpesaModule } from './mpesa/mpesa.module';
import { DatabaseModule } from './database/database.module';
import { StripeModule } from './stripe/stripe.module';
import { PaypalModule } from './paypal/paypal.module';
import { PaystackModule } from './paystack/paystack.module';
import { SequelizeModule } from '@nestjs/sequelize';
import { PaymentsHealthController } from './payments-health.controller';
import { ManualPaymentsModule } from './manual-payments/manual-payments.module';
import { Payment } from './models/payment.model';
import { ClientPaymentMethod } from './models/client-payment-method.model';
import { PaymentMethod } from './models/payment-method.model';
import { MicroserviceLoggingModule } from '@app/common/logging/microservice-logging.module';
import { PaymentsSeederService } from './PaymentsSeederService';

@Module({
    imports: [
        ConfigModule.forRoot({
            isGlobal: true,
            envFilePath: '.env'
        }),
        DatabaseModule,
        MicroserviceLoggingModule,
        MpesaModule,
        StripeModule,
        PaypalModule,
        PaystackModule,
        SequelizeModule.forFeature([
            Payment,
            ClientPaymentMethod,
            PaymentMethod
        ]),
        ManualPaymentsModule
    ],
    controllers: [PaymentsController, PaymentsHealthController],
    providers: [PaymentsService,PaymentsSeederService]
})
export class PaymentsModule {}
