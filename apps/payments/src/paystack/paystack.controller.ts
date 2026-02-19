import { Controller } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';
import { PaystackService } from './paystack.service';
import { SetupPaystackDto } from './dto/setup-paystack.dto';
import { InitiatePaystackPaymentDto } from './dto/initiate-payment.dto';

@Controller()
export class PaystackController {
    constructor(private readonly paystackService: PaystackService) {}

    @MessagePattern('paystack.setup')
    async setupPaystack(payload: {
        userId: string;
        projectId: string;
        setupPaystackDto: SetupPaystackDto;
    }) {
        const { userId, projectId, setupPaystackDto } = payload;
        const data = await this.paystackService.setupPaystack(
            userId,
            projectId,
            setupPaystackDto
        );
        return {
            status: 'success',
            message: 'Paystack configuration updated successfully',
            data
        };
    }

    @MessagePattern('paystack.updateConfig')
    async updatePaystackConfig(payload: {
        userId: string;
        projectId: string;
        accountId: string;
        setupPaystackDto: SetupPaystackDto;
    }) {
        const { userId, projectId, accountId, setupPaystackDto } = payload;
        const data = await this.paystackService.updatePaystackConfig(
            userId,
            projectId,
            accountId,
            setupPaystackDto
        );
        return {
            status: 'success',
            message: 'Paystack configuration updated successfully',
            data
        };
    }

    @MessagePattern('paystack.getConfig')
    async getPaystackConfig(payload: { userId: string; projectId: string }) {
        const { userId, projectId } = payload;
        const data = await this.paystackService.getPaystackConfigs(
            userId,
            projectId
        );
        return {
            success: true,
            data
        };
    }

    @MessagePattern('paystack.getConfigs')
    async getPaystackConfigs(payload: { userId: string; projectId: string }) {
        const { userId, projectId } = payload;
        const data = await this.paystackService.getPaystackConfigs(
            userId,
            projectId
        );
        return {
            success: true,
            data
        };
    }

    @MessagePattern('paystack.deleteConfig')
    async deletePaystackConfig(payload: {
        userId: string;
        projectId: string;
        accountId: string;
    }) {
        const { userId, projectId, accountId } = payload;
        const data = await this.paystackService.deletePaystackConfig(
            userId,
            projectId,
            accountId
        );
        return {
            status: 'success',
            message: 'Paystack account deleted successfully',
            data
        };
    }

    @MessagePattern('paystack.initiatePayment')
    async initiatePayment(payload: {
        userId: string;
        projectId: string;
        initiatePaymentDto: InitiatePaystackPaymentDto;
    }) {
        const { userId, projectId, initiatePaymentDto } = payload;
        const data = await this.paystackService.initiatePayment(
            userId,
            projectId,
            initiatePaymentDto
        );
        return {
            status: 'success',
            message: 'Payment initiated successfully',
            data
        };
    }

    @MessagePattern('paystack.handleWebhook')
    async handleWebhook(payload: {
        userId: string;
        paymentId: string;
        signature: string;
        rawBody: string;
    }) {
        const { userId, paymentId, signature, rawBody } = payload;
        await this.paystackService.handleWebhook(
            userId,
            paymentId,
            signature,
            rawBody
        );
        return {
            status: 'success',
            message: 'Webhook processed successfully'
        };
    }

    @MessagePattern('paystack.checkPaymentStatus')
    async checkPaymentStatus(payload: { userId: string; paymentId: string }) {
        const { userId, paymentId } = payload;
        const data = await this.paystackService.checkPaymentStatus(
            userId,
            paymentId
        );
        return {
            status: 'success',
            data
        };
    }

    @MessagePattern('paystack.verifyReference')
    async verifyReference(payload: { reference: string }) {
        const { reference } = payload;
        const data = await this.paystackService.verifyReference(reference);
        return {
            status: 'success',
            data
        };
    }
}