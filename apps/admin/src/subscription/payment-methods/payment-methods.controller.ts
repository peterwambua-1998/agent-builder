import { Controller } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';
import { PaymentMethodsService } from './payment-methods.service';
import type { CreatePaymentMethodDto } from './dto/create-payment-method.dto';
import type { UpdatePaymentMethodDto } from './dto/update-payment-method.dto';
import type { CreatePaymentTransactionDto } from './dto/create-payment-transaction.dto';
import { ResponseUtil } from '../common/utils/response.util';

@Controller()
export class PaymentMethodsController {
    constructor(
        private readonly paymentMethodsService: PaymentMethodsService
    ) {}

    // Payment Methods
    @MessagePattern('subscription.payment-methods.create')
    async createPaymentMethod(data: {
        createPaymentMethodDto: CreatePaymentMethodDto;
        authorization?: string;
        userId: string;
    }) {
        try {
            const result = await this.paymentMethodsService.createPaymentMethod(
                data.createPaymentMethodDto,
                data.userId
            );
            return ResponseUtil.success(
                result,
                'Payment method created successfully',
                201
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to create payment method',
                error.message,
                400
            );
        }
    }

    @MessagePattern('subscription.payment-methods.findBySubscriber')
    async findPaymentMethodsBySubscriber(data: {
        subscriberId: number;
        authorization?: string;
        userId?: string;
    }) {
        try {
            const result =
                await this.paymentMethodsService.findPaymentMethodsBySubscriber(
                    data.subscriberId,
                    data.userId
                );
            return ResponseUtil.success(
                result,
                'Payment methods retrieved successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to retrieve payment methods',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.payment-methods.findValidBySubscriber')
    async findValidPaymentMethodsBySubscriber(data: {
        subscriberId: number;
        authorization?: string;
        userId?: string;
    }) {
        try {
            const result =
                await this.paymentMethodsService.findValidPaymentMethodsBySubscriber(
                    data.subscriberId,
                    data.userId
                );
            return ResponseUtil.success(
                result,
                'Valid payment methods retrieved successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to retrieve valid payment methods',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.payment-methods.findDefault')
    async findDefaultPaymentMethod(data: {
        subscriberId: number;
        authorization?: string;
        userId?: string;
    }) {
        try {
            const result =
                await this.paymentMethodsService.findDefaultPaymentMethod(
                    data.subscriberId,
                    data.userId
                );
            if (!result) {
                return ResponseUtil.error(
                    'Default payment method not found',
                    null,
                    404
                );
            }
            return ResponseUtil.success(
                result,
                'Default payment method retrieved successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to retrieve default payment method',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.payment-methods.findOne')
    async findOnePaymentMethod(data: {
        id: number;
        authorization?: string;
        userId?: string;
    }) {
        try {
            const result =
                await this.paymentMethodsService.findOnePaymentMethod(
                    data.id,
                    data.userId
                );
            if (!result) {
                return ResponseUtil.error(
                    'Payment method not found',
                    null,
                    404
                );
            }
            return ResponseUtil.success(
                result,
                'Payment method retrieved successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to retrieve payment method',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.payment-methods.update')
    async updatePaymentMethod(data: {
        id: number;
        updatePaymentMethodDto: UpdatePaymentMethodDto;
        authorization?: string;
        userId: string;
    }) {
        try {
            const result = await this.paymentMethodsService.updatePaymentMethod(
                data.id,
                data.updatePaymentMethodDto,
                data.userId
            );
            if (!result) {
                return ResponseUtil.error(
                    'Payment method not found',
                    null,
                    404
                );
            }
            return ResponseUtil.success(
                result,
                'Payment method updated successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to update payment method',
                error.message,
                400
            );
        }
    }

    @MessagePattern('subscription.payment-methods.remove')
    async removePaymentMethod(data: {
        id: number;
        authorization?: string;
        userId: string;
    }) {
        try {
            const result = await this.paymentMethodsService.removePaymentMethod(
                data.id,
                data.userId
            );
            if (!result) {
                return ResponseUtil.error(
                    'Payment method not found',
                    null,
                    404
                );
            }
            return ResponseUtil.success(
                null,
                'Payment method deleted successfully',
                204
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to delete payment method',
                error.message,
                500
            );
        }
    }

    // Payment Transactions
    @MessagePattern('subscription.payment-transactions.create')
    async createTransaction(data: {
        createTransactionDto: CreatePaymentTransactionDto;
        authorization?: string;
        userId: string;
    }) {
        try {
            const result = await this.paymentMethodsService.createTransaction(
                data.createTransactionDto,
                data.userId
            );
            return ResponseUtil.success(
                result,
                'Payment transaction created successfully',
                201
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to create payment transaction',
                error.message,
                400
            );
        }
    }

    @MessagePattern('subscription.payment-transactions.findBySubscriber')
    async findTransactionsBySubscriber(data: {
        subscriberId: number;
        authorization?: string;
        userId?: string;
    }) {
        try {
            const result =
                await this.paymentMethodsService.findTransactionsBySubscriber(
                    data.subscriberId,
                    data.userId
                );
            return ResponseUtil.success(
                result,
                'Payment transactions retrieved successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to retrieve payment transactions',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.payment-transactions.findByPaymentMethod')
    async findTransactionsByPaymentMethod(data: {
        paymentMethodId: number;
        authorization?: string;
        userId?: string;
    }) {
        try {
            const result =
                await this.paymentMethodsService.findTransactionsByPaymentMethod(
                    data.paymentMethodId,
                    data.userId
                );
            return ResponseUtil.success(
                result,
                'Payment method transactions retrieved successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to retrieve payment method transactions',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.payment-transactions.findByStatus')
    async findTransactionsByStatus(data: {
        status: string;
        authorization?: string;
        userId?: string;
    }) {
        try {
            const result =
                await this.paymentMethodsService.findTransactionsByStatus(
                    data.status,
                    data.userId
                );
            return ResponseUtil.success(
                result,
                'Transactions by status retrieved successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to retrieve transactions by status',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.payment-transactions.findOne')
    async findOneTransaction(data: {
        id: number;
        authorization?: string;
        userId?: string;
    }) {
        try {
            const result = await this.paymentMethodsService.findOneTransaction(
                data.id,
                data.userId
            );
            if (!result) {
                return ResponseUtil.error(
                    'Payment transaction not found',
                    null,
                    404
                );
            }
            return ResponseUtil.success(
                result,
                'Payment transaction retrieved successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to retrieve payment transaction',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.payment-transactions.updateStatus')
    async updateTransactionStatus(data: {
        id: number;
        status: string;
        providerResponse?: object;
        authorization?: string;
        userId: string;
    }) {
        try {
            const result =
                await this.paymentMethodsService.updateTransactionStatus(
                    data.id,
                    data.status,
                    data.providerResponse,
                    data.userId
                );
            if (!result) {
                return ResponseUtil.error(
                    'Payment transaction not found',
                    null,
                    404
                );
            }
            return ResponseUtil.success(
                result,
                'Payment transaction status updated successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to update payment transaction status',
                error.message,
                400
            );
        }
    }
}
