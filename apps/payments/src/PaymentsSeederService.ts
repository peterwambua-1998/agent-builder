import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { PaymentMethod } from './models/payment-method.model';

@Injectable()
export class PaymentsSeederService implements OnModuleInit {
  private readonly logger = new Logger(PaymentsSeederService.name);

  constructor(
    @InjectModel(PaymentMethod)
    private readonly paymentMethodModel: typeof PaymentMethod
  ) {}

  async onModuleInit() {
    await this.seedPaymentMethods();
  }

  private async seedPaymentMethods() {
    const methods = [
      { code: 'mpesa-1', name: 'mpesa', description: 'Payments done through mpesa.', logoUrl: `${process.env.SERVER_URL || 'http://localhost:3000'}/uploads/system-images/stripe.png`, isDigital: true },
      { code: 'stripe-1', name: 'stripe', description: 'Payments done through Stripe.', logoUrl: `${process.env.SERVER_URL || 'http://localhost:3000'}/uploads/system-images/stripe.png`, isDigital: true },
      { code: 'paypal-1', name: 'paypal', description: 'Payments done through PayPal.', logoUrl: `${process.env.SERVER_URL || 'http://localhost:3000'}/uploads/system-images/paypal.png`, isDigital: true },
      { code: 'paystack-1', name: 'paystack', description: 'Payments done through Paystack.', logoUrl: `${process.env.SERVER_URL || 'http://localhost:3000'}/uploads/system-images/paystack.png`, isDigital: true },
      { code: 'cash', name: 'cash', description: 'Payments done through cash.', logoUrl: `${process.env.SERVER_URL || 'http://localhost:3000'}/uploads/system-images/paystack.png`, isDigital: true },
      { code: 'bank-transfer', name: 'bank transfer', description: 'Payments done through bank transfer.', logoUrl: `${process.env.SERVER_URL || 'http://localhost:3000'}/uploads/system-images/paystack.png`, isDigital: true },
    ];

    for (const method of methods) {
      const exists = await this.paymentMethodModel.findOne({ where: { code: method.code } });
      if (!exists) {
        await this.paymentMethodModel.create({ ...method });
        this.logger.log(`Inserted payment method: ${method.code}`);
      } else {
        this.logger.log(`Payment method already exists: ${method.code}`);
      }
    }
  }
}
