import { Controller } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';
import { ApiKeysService } from './api-keys.service';
import type { CreateApiKeyDto } from './dto/create-api-key.dto';
import type { UpdateApiKeyDto } from './dto/update-api-key.dto';
import { ResponseUtil } from '../common/utils/response.util';

@Controller()
export class ApiKeysController {
    constructor(private readonly apiKeysService: ApiKeysService) {}

    @MessagePattern('subscription.api-keys.create')
    async create(data: {
        createApiKeyDto: CreateApiKeyDto;
        authorization?: string;
        userId: string;
    }) {
        try {
            const result = await this.apiKeysService.create(
                data.createApiKeyDto,
                data.userId
            );
            return ResponseUtil.success(
                result,
                'API key created successfully',
                201
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to create API key',
                error.message,
                400
            );
        }
    }

    @MessagePattern('subscription.api-keys.findBySubscriber')
    async findBySubscriber(data: {
        subscriberId: number;
        authorization?: string;
        userId?: string;
    }) {
        try {
            const result = await this.apiKeysService.findBySubscriber(
                data.subscriberId,
                data.userId
            );
            return ResponseUtil.success(
                result,
                'API keys retrieved successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to retrieve API keys',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.api-keys.findActiveBySubscriber')
    async findActiveBySubscriber(data: {
        subscriberId: number;
        authorization?: string;
        userId?: string;
    }) {
        try {
            const result = await this.apiKeysService.findActiveBySubscriber(
                data.subscriberId,
                data.userId
            );
            return ResponseUtil.success(
                result,
                'Active API keys retrieved successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to retrieve active API keys',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.api-keys.findOne')
    async findOne(data: {
        id: number;
        authorization?: string;
        userId?: string;
    }) {
        try {
            const result = await this.apiKeysService.findOne(
                data.id,
                data.userId
            );
            if (!result) {
                return ResponseUtil.error('API key not found', null, 404);
            }
            return ResponseUtil.success(
                result,
                'API key retrieved successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to retrieve API key',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.api-keys.update')
    async update(data: {
        id: number;
        updateApiKeyDto: UpdateApiKeyDto;
        authorization?: string;
        userId: string;
    }) {
        try {
            const result = await this.apiKeysService.update(
                data.id,
                data.updateApiKeyDto,
                data.userId
            );
            if (!result) {
                return ResponseUtil.error('API key not found', null, 404);
            }
            return ResponseUtil.success(result, 'API key updated successfully');
        } catch (error) {
            return ResponseUtil.error(
                'Failed to update API key',
                error.message,
                400
            );
        }
    }

    @MessagePattern('subscription.api-keys.deactivate')
    async deactivate(data: {
        id: number;
        authorization?: string;
        userId: string;
    }) {
        try {
            const result = await this.apiKeysService.deactivate(
                data.id,
                data.userId
            );
            if (!result) {
                return ResponseUtil.error('API key not found', null, 404);
            }
            return ResponseUtil.success(
                result,
                'API key deactivated successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to deactivate API key',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.api-keys.remove')
    async remove(data: { id: number; authorization?: string; userId: string }) {
        try {
            const result = await this.apiKeysService.remove(
                data.id,
                data.userId
            );
            if (!result) {
                return ResponseUtil.error('API key not found', null, 404);
            }
            return ResponseUtil.success(
                null,
                'API key deleted successfully',
                204
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to delete API key',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.api-keys.validate')
    async validateApiKey(data: {
        apiKey: string;
        authorization?: string;
        userId?: string;
    }) {
        try {
            const result = await this.apiKeysService.validateApiKey(
                data.apiKey,
                data.userId
            );
            if (!result) {
                return ResponseUtil.error(
                    'Invalid or expired API key',
                    null,
                    401
                );
            }
            return ResponseUtil.success(
                result,
                'API key validated successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to validate API key',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.api-keys.updateLastUsed')
    async updateLastUsed(data: {
        id: number;
        authorization?: string;
        userId: string;
    }) {
        try {
            const result = await this.apiKeysService.updateLastUsed(
                data.id,
                data.userId
            );
            if (!result) {
                return ResponseUtil.error('API key not found', null, 404);
            }
            return ResponseUtil.success(
                result,
                'API key last used updated successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to update API key last used',
                error.message,
                500
            );
        }
    }
}
