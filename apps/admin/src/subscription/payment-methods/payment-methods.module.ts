import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { PaymentMethodsService } from './payment-methods.service';
import { PaymentMethodsController } from './payment-methods.controller';
import { SubscriptionPaymentMethod } from './models/subscription-payment-method.model';
import { PaymentTransaction } from './models/payment-transaction.model';

@Module({
    imports: [
        SequelizeModule.forFeature([
            SubscriptionPaymentMethod,
            PaymentTransaction
        ])
    ],
    controllers: [PaymentMethodsController],
    providers: [PaymentMethodsService],
    exports: [PaymentMethodsService]
})
export class PaymentMethodsModule {}
