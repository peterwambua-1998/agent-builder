import { Controller } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';
import { SubscriptionsService } from './subscriptions.service';
import type { CreateSubscriptionDto } from './dto/create-subscription.dto';
import type { UpdateSubscriptionDto } from './dto/update-subscription.dto';
import { ResponseUtil } from '../common/utils/response.util';

@Controller()
export class SubscriptionsController {
    constructor(private readonly subscriptionsService: SubscriptionsService) {}

    @MessagePattern('subscription.subscriptions.create')
    async create(data: {
        createSubscriptionDto: CreateSubscriptionDto;
        authorization?: string;
        userId: string;
    }) {
        try {
            const result = await this.subscriptionsService.create(
                data.createSubscriptionDto,
                data.userId
            );
            return ResponseUtil.success(
                result,
                'Subscription created successfully',
                201
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to create subscription',
                error.message,
                400
            );
        }
    }

    @MessagePattern('subscription.subscriptions.findAll')
    async findAll(data: {
        page?: number;
        limit?: number;
        authorization?: string;
        userId?: string;
    }) {
        try {
            const { page = 1, limit = 10, userId } = data;
            const result = await this.subscriptionsService.findAll(
                page,
                limit,
                userId
            );
            return ResponseUtil.paginated(
                result.data,
                page,
                limit,
                result.total,
                'Subscriptions retrieved successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to retrieve subscriptions',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.subscriptions.findBySubscriber')
    async findBySubscriber(data: {
        subscriber_id: number;
        page?: number;
        limit?: number;
        authorization?: string;
        userId?: string;
    }) {
        try {
            const { subscriber_id, page = 1, limit = 10, userId } = data;
            const result = await this.subscriptionsService.findBySubscriber(
                subscriber_id,
                page,
                limit,
                userId
            );
            return ResponseUtil.paginated(
                result.data,
                page,
                limit,
                result.total,
                'Subscriber subscriptions retrieved successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to retrieve subscriber subscriptions',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.subscriptions.findByStatus')
    async findByStatus(data: {
        status: string;
        page?: number;
        limit?: number;
        authorization?: string;
        userId?: string;
    }) {
        try {
            const { status, page = 1, limit = 10, userId } = data;
            const result = await this.subscriptionsService.findByStatus(
                status,
                page,
                limit,
                userId
            );
            return ResponseUtil.paginated(
                result.data,
                page,
                limit,
                result.total,
                'Subscriptions by status retrieved successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to retrieve subscriptions by status',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.subscriptions.findOne')
    async findOne(data: {
        id: number;
        authorization?: string;
        userId?: string;
    }) {
        try {
            const result = await this.subscriptionsService.findOne(
                data.id,
                data.userId
            );
            if (!result) {
                return ResponseUtil.error('Subscription not found', null, 404);
            }
            return ResponseUtil.success(
                result,
                'Subscription retrieved successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to retrieve subscription',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.subscriptions.update')
    async update(data: {
        id: number;
        updateSubscriptionDto: UpdateSubscriptionDto;
        authorization?: string;
        userId: string;
    }) {
        try {
            const result = await this.subscriptionsService.update(
                data.id,
                data.updateSubscriptionDto,
                data.userId
            );
            if (!result) {
                return ResponseUtil.error('Subscription not found', null, 404);
            }
            return ResponseUtil.success(
                result,
                'Subscription updated successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to update subscription',
                error.message,
                400
            );
        }
    }

    @MessagePattern('subscription.subscriptions.cancel')
    async cancel(data: {
        id: number;
        reason?: string;
        authorization?: string;
        userId?: string;
    }) {
        try {
            const result = await this.subscriptionsService.cancel(
                data.id,
                data.reason,
                data.userId
            );
            if (!result) {
                return ResponseUtil.error('Subscription not found', null, 404);
            }
            return ResponseUtil.success(
                result,
                'Subscription cancelled successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to cancel subscription',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.subscriptions.upgrade')
    async upgrade(data: {
        id: number;
        new_plan_id: number;
        authorization?: string;
        userId?: string;
    }) {
        try {
            const result = await this.subscriptionsService.upgrade(
                data.id,
                data.new_plan_id,
                data.userId
            );
            if (!result) {
                return ResponseUtil.error('Subscription not found', null, 404);
            }
            return ResponseUtil.success(
                result,
                'Subscription upgraded successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to upgrade subscription',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.subscriptions.remove')
    async remove(data: { id: number; authorization?: string; userId: string }) {
        try {
            const result = await this.subscriptionsService.remove(
                data.id,
                data.userId
            );
            if (!result) {
                return ResponseUtil.error('Subscription not found', null, 404);
            }
            return ResponseUtil.success(
                null,
                'Subscription deleted successfully',
                204
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to delete subscription',
                error.message,
                500
            );
        }
    }
}
