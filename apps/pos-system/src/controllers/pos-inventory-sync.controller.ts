import { Controller } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';
import { PosInventorySyncService } from '../services/pos-inventory-sync.service';
import type {
    CreatePosInventorySyncDto,
    UpdatePosInventorySyncDto
} from '../dto/pos-inventory-sync.dto';

@Controller()
export class PosInventorySyncController {
    constructor(
        private readonly posInventorySyncService: PosInventorySyncService
    ) {}

    @MessagePattern('pos.inventory-syncs.create')
    async create(data: {
        createDto: CreatePosInventorySyncDto;
        userId: string;
        projectId: string;
    }) {
        try {
            const result = await this.posInventorySyncService.create(
                data.createDto,
                data.userId,
                data.projectId
            );
            return {
                success: true,
                message: 'POS Inventory Sync created successfully',
                data: result
            };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to create POS Inventory Sync',
                error: error.message,
                status: error.status || 500
            };
        }
    }

    @MessagePattern('pos.inventory-syncs.findAll')
    async findAll(data: {
        userId: string;
        projectId: string;
        subscriberPosConfigId?: string;
        syncDirection?: string;
    }) {
        try {
            const result = await this.posInventorySyncService.findAll(
                data.userId,
                data.projectId,
                data.subscriberPosConfigId,
                data.syncDirection
            );
            return {
                success: true,
                message: 'POS Inventory Syncs retrieved successfully',
                data: result
            };
        } catch (error) {
            return {
                success: false,
                message:
                    error.message || 'Failed to retrieve POS Inventory Syncs',
                error: error.message,
                status: error.status || 500
            };
        }
    }

    @MessagePattern('pos.inventory-syncs.findOne')
    async findOne(data: { id: string; userId: string; projectId: string }) {
        try {
            const result = await this.posInventorySyncService.findOne(
                data.id,
                data.userId,
                data.projectId
            );
            return {
                success: true,
                message: 'POS Inventory Sync retrieved successfully',
                data: result
            };
        } catch (error) {
            return {
                success: false,
                message:
                    error.message || 'Failed to retrieve POS Inventory Sync',
                error: error.message,
                status: error.status || 500
            };
        }
    }

    @MessagePattern('pos.inventory-syncs.update')
    async update(data: {
        id: string;
        updateDto: UpdatePosInventorySyncDto;
        userId: string;
        projectId: string;
    }) {
        try {
            const result = await this.posInventorySyncService.update(
                data.id,
                data.updateDto,
                data.userId,
                data.projectId
            );
            return {
                success: true,
                message: 'POS Inventory Sync updated successfully',
                data: result
            };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to update POS Inventory Sync',
                error: error.message,
                status: error.status || 500
            };
        }
    }

    @MessagePattern('pos.inventory-syncs.remove')
    async remove(data: { id: string; userId: string; projectId: string }) {
        try {
            await this.posInventorySyncService.remove(
                data.id,
                data.userId,
                data.projectId
            );
            return {
                success: true,
                message: 'POS Inventory Sync deleted successfully'
            };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to delete POS Inventory Sync',
                error: error.message,
                status: error.status || 500
            };
        }
    }

    @MessagePattern('pos.inventory-syncs.markAsCompleted')
    async markAsCompleted(data: {
        id: string;
        userId: string;
        projectId: string;
        newQuantity?: number;
    }) {
        try {
            const result = await this.posInventorySyncService.markAsCompleted(
                data.id,
                data.userId,
                data.projectId,
                data.newQuantity
            );
            return {
                success: true,
                message: 'POS Inventory Sync marked as completed',
                data: result
            };
        } catch (error) {
            return {
                success: false,
                message:
                    error.message ||
                    'Failed to mark POS Inventory Sync as completed',
                error: error.message,
                status: error.status || 500
            };
        }
    }

    @MessagePattern('pos.inventory-syncs.markAsFailed')
    async markAsFailed(data: {
        id: string;
        userId: string;
        projectId: string;
        errorMessage: string;
    }) {
        try {
            const result = await this.posInventorySyncService.markAsFailed(
                data.id,
                data.userId,
                data.projectId,
                data.errorMessage
            );
            return {
                success: true,
                message: 'POS Inventory Sync marked as failed',
                data: result
            };
        } catch (error) {
            return {
                success: false,
                message:
                    error.message ||
                    'Failed to mark POS Inventory Sync as failed',
                error: error.message,
                status: error.status || 500
            };
        }
    }
}
