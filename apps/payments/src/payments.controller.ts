import { Controller, Get } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { PaymentsService } from './payments.service';

@Controller()
export class PaymentsController {
    constructor(private readonly paymentsService: PaymentsService) {}

    @Get()
    getHello(): string {
        return this.paymentsService.getHello();
    }

    @MessagePattern('crm.payments.findByInvoiceId')
    async findByInvoiceId(@Payload() data: { invoiceId: string }) {
        try {
            const payments = await this.paymentsService.findByInvoiceId(
                data.invoiceId
            );
            return {
                success: true,
                data: { payments },
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            return {
                success: false,
                error: error.message,
                timestamp: new Date().toISOString()
            };
        }
    }
}
