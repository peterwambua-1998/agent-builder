import { Controller } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';
import { PosOrderSyncService } from '../services/pos-order-sync.service';
import type {
    CreatePosOrderSyncDto,
    UpdatePosOrderSyncDto
} from '../dto/pos-order-sync.dto';

@Controller()
export class PosOrderSyncController {
    constructor(private readonly posOrderSyncService: PosOrderSyncService) {}

    @MessagePattern('pos.order-syncs.create')
    async create(data: {
        createDto: CreatePosOrderSyncDto;
        userId: string;
        projectId: string;
    }) {
        try {
            const result = await this.posOrderSyncService.create(
                data.createDto,
                data.userId,
                data.projectId
            );
            return {
                success: true,
                message: 'POS Order Sync created successfully',
                data: result
            };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to create POS Order Sync',
                error: error.message,
                status: error.status || 500
            };
        }
    }

    @MessagePattern('pos.order-syncs.findAll')
    async findAll(data: {
        userId: string;
        projectId: string;
        subscriberPosConfigId?: string;
        syncDirection?: string;
    }) {
        try {
            const result = await this.posOrderSyncService.findAll(
                data.userId,
                data.projectId,
                data.subscriberPosConfigId,
                data.syncDirection
            );
            return {
                success: true,
                message: 'POS Order Syncs retrieved successfully',
                data: result
            };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to retrieve POS Order Syncs',
                error: error.message,
                status: error.status || 500
            };
        }
    }

    @MessagePattern('pos.order-syncs.findOne')
    async findOne(data: { id: string; userId: string; projectId: string }) {
        try {
            const result = await this.posOrderSyncService.findOne(
                data.id,
                data.userId,
                data.projectId
            );
            return {
                success: true,
                message: 'POS Order Sync retrieved successfully',
                data: result
            };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to retrieve POS Order Sync',
                error: error.message,
                status: error.status || 500
            };
        }
    }

    @MessagePattern('pos.order-syncs.update')
    async update(data: {
        id: string;
        updateDto: UpdatePosOrderSyncDto;
        userId: string;
        projectId: string;
    }) {
        try {
            const result = await this.posOrderSyncService.update(
                data.id,
                data.updateDto,
                data.userId,
                data.projectId
            );
            return {
                success: true,
                message: 'POS Order Sync updated successfully',
                data: result
            };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to update POS Order Sync',
                error: error.message,
                status: error.status || 500
            };
        }
    }

    @MessagePattern('pos.order-syncs.remove')
    async remove(data: { id: string; userId: string; projectId: string }) {
        try {
            await this.posOrderSyncService.remove(
                data.id,
                data.userId,
                data.projectId
            );
            return {
                success: true,
                message: 'POS Order Sync deleted successfully'
            };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to delete POS Order Sync',
                error: error.message,
                status: error.status || 500
            };
        }
    }

    @MessagePattern('pos.order-syncs.markAsCompleted')
    async markAsCompleted(data: {
        id: string;
        userId: string;
        projectId: string;
        syncData?: any;
    }) {
        try {
            const result = await this.posOrderSyncService.markAsCompleted(
                data.id,
                data.userId,
                data.projectId,
                data.syncData
            );
            return {
                success: true,
                message: 'POS Order Sync marked as completed',
                data: result
            };
        } catch (error) {
            return {
                success: false,
                message:
                    error.message ||
                    'Failed to mark POS Order Sync as completed',
                error: error.message,
                status: error.status || 500
            };
        }
    }

    @MessagePattern('pos.order-syncs.markAsFailed')
    async markAsFailed(data: {
        id: string;
        userId: string;
        projectId: string;
        errorMessage: string;
    }) {
        try {
            const result = await this.posOrderSyncService.markAsFailed(
                data.id,
                data.userId,
                data.projectId,
                data.errorMessage
            );
            return {
                success: true,
                message: 'POS Order Sync marked as failed',
                data: result
            };
        } catch (error) {
            return {
                success: false,
                message:
                    error.message || 'Failed to mark POS Order Sync as failed',
                error: error.message,
                status: error.status || 500
            };
        }
    }
}
