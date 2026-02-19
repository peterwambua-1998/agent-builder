import { Controller } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';
import { SubscriberPosConfigService } from '../services/subscriber-pos-config.service';
import type {
    CreateSubscriberPosConfigDto,
    UpdateSubscriberPosConfigDto
} from '../dto/subscriber-pos-config.dto';

@Controller()
export class SubscriberPosConfigController {
    constructor(
        private readonly subscriberPosConfigService: SubscriberPosConfigService
    ) {}

    @MessagePattern('pos.subscriber-configs.create')
    async create(data: {
        createDto: CreateSubscriberPosConfigDto;
        userId: string;
        projectId: string;
    }) {
        try {
            const result = await this.subscriberPosConfigService.create(
                data.createDto,
                data.userId,
                data.projectId
            );
            return {
                success: true,
                message: 'Subscriber POS Config created successfully',
                data: result
            };
        } catch (error) {
            return {
                success: false,
                message:
                    error.message || 'Failed to create Subscriber POS Config',
                error: error.message,
                status: error.status || 500
            };
        }
    }

    @MessagePattern('pos.subscriber-configs.findAll')
    async findAll(data: {
        userId: string;
        projectId: string;
        subscriberId?: string;
    }) {
        try {
            const result = await this.subscriberPosConfigService.findAll(
                data.userId,
                data.projectId,
                data.subscriberId
            );
            return {
                success: true,
                message: 'Subscriber POS Configs retrieved successfully',
                data: result
            };
        } catch (error) {
            return {
                success: false,
                message:
                    error.message ||
                    'Failed to retrieve Subscriber POS Configs',
                error: error.message,
                status: error.status || 500
            };
        }
    }

    @MessagePattern('pos.subscriber-configs.findOne')
    async findOne(data: { id: string; userId: string; projectId: string }) {
        try {
            const result = await this.subscriberPosConfigService.findOne(
                data.id,
                data.userId,
                data.projectId
            );
            return {
                success: true,
                message: 'Subscriber POS Config retrieved successfully',
                data: result
            };
        } catch (error) {
            return {
                success: false,
                message:
                    error.message || 'Failed to retrieve Subscriber POS Config',
                error: error.message,
                status: error.status || 500
            };
        }
    }

    @MessagePattern('pos.subscriber-configs.update')
    async update(data: {
        id: string;
        updateDto: UpdateSubscriberPosConfigDto;
        userId: string;
        projectId: string;
    }) {
        try {
            const result = await this.subscriberPosConfigService.update(
                data.id,
                data.updateDto,
                data.userId,
                data.projectId
            );
            return {
                success: true,
                message: 'Subscriber POS Config updated successfully',
                data: result
            };
        } catch (error) {
            return {
                success: false,
                message:
                    error.message || 'Failed to update Subscriber POS Config',
                error: error.message,
                status: error.status || 500
            };
        }
    }

    @MessagePattern('pos.subscriber-configs.remove')
    async remove(data: { id: string; userId: string; projectId: string }) {
        try {
            await this.subscriberPosConfigService.remove(
                data.id,
                data.userId,
                data.projectId
            );
            return {
                success: true,
                message: 'Subscriber POS Config deleted successfully'
            };
        } catch (error) {
            return {
                success: false,
                message:
                    error.message || 'Failed to delete Subscriber POS Config',
                error: error.message,
                status: error.status || 500
            };
        }
    }

    @MessagePattern('pos.subscriber-configs.updateLastSync')
    async updateLastSync(data: {
        id: string;
        userId: string;
        projectId: string;
    }) {
        try {
            const result = await this.subscriberPosConfigService.updateLastSync(
                data.id,
                data.userId,
                data.projectId
            );
            return {
                success: true,
                message: 'Last sync updated successfully',
                data: result
            };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to update last sync',
                error: error.message,
                status: error.status || 500
            };
        }
    }
}
