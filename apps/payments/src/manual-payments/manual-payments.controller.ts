import { Controller, Inject } from '@nestjs/common';
import { ManualPaymentsService } from './manual-payments.service';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { ManualPaymentDto } from './dto/manual-payment.dto';

@Controller('manual-payments')
export class ManualPaymentsController {
    /**
     *
     */
    constructor(private readonly manualPaymentService: ManualPaymentsService) {}

    @MessagePattern('payments.manual')
    async manualPayments(@Payload() paymentData: ManualPaymentDto) {
        console.log('paymentData', paymentData);

        return await this.manualPaymentService.addPayment(paymentData);
    }
}
