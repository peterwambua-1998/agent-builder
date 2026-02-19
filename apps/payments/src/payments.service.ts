import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Payment } from './models/payment.model';

@Injectable()
export class PaymentsService {
    constructor(
        @InjectModel(Payment)
        private paymentModel: typeof Payment
    ) {}

    getHello(): string {
        return 'Hello World!';
    }

    async findByInvoiceId(invoiceId: string): Promise<Payment[]> {
        return await this.paymentModel.findAll({
            where: { invoiceId },
            order: [['createdAt', 'DESC']]
        });
    }
}
