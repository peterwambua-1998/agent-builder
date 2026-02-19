import { Controller } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';
import { SubscribersService } from './subscribers.service';
import type { CreateSubscriberDto } from './dto/create-subscriber.dto';
import type { UpdateSubscriberDto } from './dto/update-subscriber.dto';
import { ResponseUtil } from '../common/utils/response.util';

@Controller()
export class SubscribersController {
    constructor(private readonly subscribersService: SubscribersService) {}

    @MessagePattern('subscription.subscribers.create')
    async create(data: {
        createSubscriberDto: CreateSubscriberDto;
        authorization?: string;
        userId: string;
    }) {
        try {
            const result = await this.subscribersService.create(
                data.createSubscriberDto,
                data.userId
            );
            return ResponseUtil.success(
                result,
                'Subscriber created successfully',
                201
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to create subscriber',
                error.message,
                400
            );
        }
    }

    @MessagePattern('subscription.subscribers.findAll')
    async findAll(data: {
        page?: number;
        limit?: number;
        authorization?: string;
        userId?: string;
    }) {
        try {
            const { page = 1, limit = 10, userId } = data;
            const result = await this.subscribersService.findAll(
                page,
                limit,
                userId
            );
            return ResponseUtil.paginated(
                result.data,
                page,
                limit,
                result.total,
                'Subscribers retrieved successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to retrieve subscribers',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.subscribers.findOne')
    async findOne(data: {
        id: number;
        authorization?: string;
        userId?: string;
    }) {
        try {
            const result = await this.subscribersService.findOne(
                data.id,
                data.userId
            );
            if (!result) {
                return ResponseUtil.error('Subscriber not found', null, 404);
            }
            return ResponseUtil.success(
                result,
                'Subscriber retrieved successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to retrieve subscriber',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.subscribers.findByEmail')
    async findByEmail(data: {
        email: string;
        authorization?: string;
        userId?: string;
    }) {
        try {
            const result = await this.subscribersService.findByEmail(
                data.email,
                data.userId
            );
            if (!result) {
                return ResponseUtil.error('Subscriber not found', null, 404);
            }
            return ResponseUtil.success(
                result,
                'Subscriber retrieved successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to retrieve subscriber',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.subscribers.update')
    async update(data: {
        id: number;
        updateSubscriberDto: UpdateSubscriberDto;
        authorization?: string;
        userId: string;
    }) {
        try {
            const result = await this.subscribersService.update(
                data.id,
                data.updateSubscriberDto,
                data.userId
            );
            if (!result) {
                return ResponseUtil.error('Subscriber not found', null, 404);
            }
            return ResponseUtil.success(
                result,
                'Subscriber updated successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to update subscriber',
                error.message,
                400
            );
        }
    }

    @MessagePattern('subscription.subscribers.remove')
    async remove(data: { id: number; authorization?: string; userId: string }) {
        try {
            const result = await this.subscribersService.remove(
                data.id,
                data.userId
            );
            if (!result) {
                return ResponseUtil.error('Subscriber not found', null, 404);
            }
            return ResponseUtil.success(
                null,
                'Subscriber deleted successfully',
                204
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to delete subscriber',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.subscribers.updateLastLogin')
    async updateLastLogin(data: {
        id: number;
        authorization?: string;
        userId: string;
    }) {
        try {
            const result = await this.subscribersService.updateLastLogin(
                data.id,
                data.userId
            );
            if (!result) {
                return ResponseUtil.error('Subscriber not found', null, 404);
            }
            return ResponseUtil.success(
                result,
                'Last login updated successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to update last login',
                error.message,
                500
            );
        }
    }
}
