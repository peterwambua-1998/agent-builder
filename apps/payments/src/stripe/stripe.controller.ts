import { Controller } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';
import { StripeService } from './stripe.service';
import { SetupStripeDto } from './dto/setup-stripe.dto';
import { InitiateStripePaymentDto } from './dto/initiate-payment.dto';

@Controller()
export class StripeController {
    constructor(private readonly stripeService: StripeService) { }

    @MessagePattern('stripe.setup')
    async setupStripe(payload: {
        userId: string;
        projectId: string;
        setupStripeDto: SetupStripeDto;
    }) {
        console.log('Received payload:', payload);

        const { userId, projectId, setupStripeDto } = payload;
        const data = await this.stripeService.setupStripe(
            userId,
            projectId,
            setupStripeDto
        );
        return {
            status: 'success',
            message: 'Stripe configuration created successfully',
            data
        };
    }

    @MessagePattern('stripe.updateConfig')
    async updateStripeConfig(payload: {
        userId: string;
        projectId: string;
        accountId: string;
        setupStripeDto: SetupStripeDto;
    }) {
        const { userId, projectId, accountId, setupStripeDto } = payload;
        const data = await this.stripeService.updateStripeConfig(
            userId,
            projectId,
            accountId,
            setupStripeDto
        );
        return {
            status: 'success',
            message: 'Stripe configuration updated successfully',
            data
        };
    }

    @MessagePattern('stripe.getConfig')
    async getStripeConfig(payload: { userId: string; projectId: string }) {
        const { userId, projectId } = payload;
        const data = await this.stripeService.getStripeConfigs(
            userId,
            projectId
        );
        return {
            success: true,
            data
        };
    }

    @MessagePattern('stripe.getConfigs')
    async getStripeConfigs(payload: { userId: string; projectId: string }) {
        const { userId, projectId } = payload;
        const data = await this.stripeService.getStripeConfigs(
            userId,
            projectId
        );
        return {
            success: true,
            data
        };
    }

    @MessagePattern('stripe.deleteConfig')
    async deleteStripeConfig(payload: {
        userId: string;
        projectId: string;
        accountId: string;
    }) {
        const { userId, projectId, accountId } = payload;
        const data = await this.stripeService.deleteStripeConfig(
            userId,
            projectId,
            accountId
        );
        return {
            status: 'success',
            message: 'Stripe account deleted successfully',
            data
        };
    }

    @MessagePattern('stripe.initiatePayment')
    async initiatePayment(payload: {
        userId: string;
        projectId: string;
        initiatePaymentDto: any;
    }) {
        const { userId, projectId, initiatePaymentDto } = payload;
        const data = await this.stripeService.initiatePayment(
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

    @MessagePattern('stripe.handleWebhook')
    async handleWebhook(payload: {
        signature: string;
        rawBody: string; // base64 encoded
    }) {
        const { signature, rawBody } = payload;

        // Convert base64 back to Buffer
        const rawBodyBuffer = Buffer.from(rawBody, 'base64');

        await this.stripeService.handleWebhook(
            signature,
            rawBodyBuffer
        );
        return {
            status: 'success',
            message: 'Webhook processed successfully'
        };
    }

    @MessagePattern('stripe.checkPaymentStatus')
    async checkPaymentStatus(payload: { userId: string; paymentId: string }) {
        const { userId, paymentId } = payload;
        const data = await this.stripeService.checkPaymentStatus(
            userId,
            paymentId
        );
        return {
            status: 'success',
            data
        };
    }

    @MessagePattern('stripe.verifySession')
    async verifySession(payload: { sessionId: string }) {
        const { sessionId } = payload;
        const data = await this.stripeService.verifySession(sessionId);
        return {
            status: 'success',
            data
        };
    }
}