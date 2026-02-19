import { Inject, Injectable } from '@nestjs/common';
import { Payment } from '../models/payment.model';
import { InjectModel } from '@nestjs/sequelize';
import { ManualPaymentDto } from './dto/manual-payment.dto';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import sequelize from 'sequelize';

@Injectable()
export class ManualPaymentsService {
    constructor(
        @InjectModel(Payment)
        private paymentModel: typeof Payment,
        @Inject('ORDERS_SERVICE')
        private readonly ordersClient: ClientProxy
    ) {}

    async addPayment(paymentData: ManualPaymentDto) {
        console.log('orderId', paymentData.orderId);

        try {
            // find invoice by id
            let invoice = await firstValueFrom(
                this.ordersClient.send('crm.orders.invoices.findOne', {
                    invoiceId: paymentData.invoiceId
                })
            );

            if (invoice.paymentStatus == 'Paid') {
                return { success: true, message: 'Invoice already full paid' };
            }

            const referenceNumber = `PAY-${Date.now().toString().slice(-8)}`;

            const payment = await this.paymentModel.create({
                referenceNumber,
                status: 'Completed', // Default to completed for now
                ...paymentData
            });

            const payments: any[] = await this.paymentModel.findAll({
                where: { invoiceId: paymentData.invoiceId },
                attributes: [
                    [sequelize.fn('SUM', sequelize.col('amount')), 'totalPaid']
                ],
                raw: true
            });

            const totalPaid = parseFloat(payments[0].totalPaid || 0);
            const totalAmount = parseFloat(invoice.totalAmount);

            // Update invoice payment status if fully paid
            if (totalPaid >= totalAmount) {
                // Update invoice status (this will also update the order status)
                await firstValueFrom(
                    this.ordersClient.send('crm.orders.invoices.updateStatus', {
                        invoiceId: paymentData.invoiceId,
                        status: 'Paid'
                    })
                );

                console.log('Payment status updated to Paid');
            } else if (totalPaid > 0) {
                // Partially paid - update invoice status (this will also update the order status)
                await firstValueFrom(
                    this.ordersClient.send('crm.orders.invoices.updateStatus', {
                        invoiceId: paymentData.invoiceId,
                        status: 'Partial'
                    })
                );

                console.log('Payment status updated to Partial');
            }

            return {
                payment: await payment.reload(),
                success: true
            };
        } catch (error) {
            console.log('manual payment error', error.stack);
            throw error;
        }
    }
}
