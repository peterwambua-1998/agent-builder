import { Controller } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';
import { SubscriptionPlansService } from './subscription-plans.service';
import type { CreateSubscriptionPlanDto } from './dto/create-subscription-plan.dto';
import type { UpdateSubscriptionPlanDto } from './dto/update-subscription-plan.dto';
import { ResponseUtil } from '../common/utils/response.util';

@Controller()
export class SubscriptionPlansController {
    constructor(
        private readonly subscriptionPlansService: SubscriptionPlansService
    ) {}

    @MessagePattern('subscription.plans.create')
    async create(data: {
        createPlanDto: CreateSubscriptionPlanDto;
        authorization?: string;
        userId: string;
    }) {
        try {
            const result = await this.subscriptionPlansService.create(
                data.createPlanDto,
                data.userId
            );
            return ResponseUtil.success(
                result,
                'Subscription plan created successfully',
                201
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to create subscription plan',
                error.message,
                400
            );
        }
    }

    @MessagePattern('subscription.plans.findAll')
    async findAll(data: {
        page?: number;
        limit?: number;
        authorization?: string;
        userId?: string;
    }) {
        try {
            const { page = 1, limit = 10, userId } = data;
            const result = await this.subscriptionPlansService.findAll(
                page,
                limit,
                userId
            );
            return ResponseUtil.paginated(
                result.data,
                page,
                limit,
                result.total,
                'Subscription plans retrieved successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to retrieve subscription plans',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.plans.findByActive')
    async findByActive(data: {
        active: boolean;
        authorization?: string;
        userId?: string;
    }) {
        try {
            const result = await this.subscriptionPlansService.findByActive(
                data.active,
                data.userId
            );
            return ResponseUtil.success(
                result,
                'Active subscription plans retrieved successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to retrieve active subscription plans',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.plans.findOne')
    async findOne(data: {
        id: number;
        authorization?: string;
        userId?: string;
    }) {
        try {
            const result = await this.subscriptionPlansService.findOne(
                data.id,
                data.userId
            );
            if (!result) {
                return ResponseUtil.error(
                    'Subscription plan not found',
                    null,
                    404
                );
            }
            return ResponseUtil.success(
                result,
                'Subscription plan retrieved successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to retrieve subscription plan',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.plans.update')
    async update(data: {
        id: number;
        updatePlanDto: UpdateSubscriptionPlanDto;
        authorization?: string;
        userId: string;
    }) {
        try {
            const result = await this.subscriptionPlansService.update(
                data.id,
                data.updatePlanDto,
                data.userId
            );
            if (!result) {
                return ResponseUtil.error(
                    'Subscription plan not found',
                    null,
                    404
                );
            }
            return ResponseUtil.success(
                result,
                'Subscription plan updated successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to update subscription plan',
                error.message,
                400
            );
        }
    }

    @MessagePattern('subscription.plans.remove')
    async remove(data: { id: number; authorization?: string; userId: string }) {
        try {
            const result = await this.subscriptionPlansService.remove(
                data.id,
                data.userId
            );
            if (!result) {
                return ResponseUtil.error(
                    'Subscription plan not found',
                    null,
                    404
                );
            }
            return ResponseUtil.success(
                null,
                'Subscription plan deactivated successfully',
                204
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to deactivate subscription plan',
                error.message,
                500
            );
        }
    }
}
