import { Controller } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';
import { PosSyncTaskService } from '../services/pos-sync-task.service';
import type {
    CreatePosSyncTaskDto,
    UpdatePosSyncTaskDto
} from '../dto/pos-sync-task.dto';

@Controller()
export class PosSyncTaskController {
    constructor(private readonly posSyncTaskService: PosSyncTaskService) {}

    @MessagePattern('pos.sync-tasks.create')
    async create(data: {
        createDto: CreatePosSyncTaskDto;
        userId: string;
        projectId: string;
    }) {
        try {
            const result = await this.posSyncTaskService.create(
                data.createDto,
                data.userId,
                data.projectId
            );
            return {
                success: true,
                message: 'POS Sync Task created successfully',
                data: result
            };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to create POS Sync Task',
                error: error.message,
                status: error.status || 500
            };
        }
    }

    @MessagePattern('pos.sync-tasks.findAll')
    async findAll(data: {
        userId: string;
        projectId: string;
        subscriberPosConfigId?: string;
        taskType?: string;
    }) {
        try {
            const result = await this.posSyncTaskService.findAll(
                data.userId,
                data.projectId,
                data.subscriberPosConfigId,
                data.taskType
            );
            return {
                success: true,
                message: 'POS Sync Tasks retrieved successfully',
                data: result
            };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to retrieve POS Sync Tasks',
                error: error.message,
                status: error.status || 500
            };
        }
    }

    @MessagePattern('pos.sync-tasks.findOne')
    async findOne(data: { id: string; userId: string; projectId: string }) {
        try {
            const result = await this.posSyncTaskService.findOne(
                data.id,
                data.userId,
                data.projectId
            );
            return {
                success: true,
                message: 'POS Sync Task retrieved successfully',
                data: result
            };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to retrieve POS Sync Task',
                error: error.message,
                status: error.status || 500
            };
        }
    }

    @MessagePattern('pos.sync-tasks.update')
    async update(data: {
        id: string;
        updateDto: UpdatePosSyncTaskDto;
        userId: string;
        projectId: string;
    }) {
        try {
            const result = await this.posSyncTaskService.update(
                data.id,
                data.updateDto,
                data.userId,
                data.projectId
            );
            return {
                success: true,
                message: 'POS Sync Task updated successfully',
                data: result
            };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to update POS Sync Task',
                error: error.message,
                status: error.status || 500
            };
        }
    }

    @MessagePattern('pos.sync-tasks.remove')
    async remove(data: { id: string; userId: string; projectId: string }) {
        try {
            await this.posSyncTaskService.remove(
                data.id,
                data.userId,
                data.projectId
            );
            return {
                success: true,
                message: 'POS Sync Task deleted successfully'
            };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to delete POS Sync Task',
                error: error.message,
                status: error.status || 500
            };
        }
    }

    @MessagePattern('pos.sync-tasks.start')
    async startTask(data: { id: string; userId: string; projectId: string }) {
        try {
            const result = await this.posSyncTaskService.startTask(
                data.id,
                data.userId,
                data.projectId
            );
            return {
                success: true,
                message: 'POS Sync Task started successfully',
                data: result
            };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to start POS Sync Task',
                error: error.message,
                status: error.status || 500
            };
        }
    }

    @MessagePattern('pos.sync-tasks.complete')
    async completeTask(data: {
        id: string;
        userId: string;
        projectId: string;
        resultSummary?: any;
    }) {
        try {
            const result = await this.posSyncTaskService.completeTask(
                data.id,
                data.userId,
                data.projectId,
                data.resultSummary
            );
            return {
                success: true,
                message: 'POS Sync Task completed successfully',
                data: result
            };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to complete POS Sync Task',
                error: error.message,
                status: error.status || 500
            };
        }
    }

    @MessagePattern('pos.sync-tasks.fail')
    async failTask(data: {
        id: string;
        userId: string;
        projectId: string;
        errorDetails: string;
    }) {
        try {
            const result = await this.posSyncTaskService.failTask(
                data.id,
                data.userId,
                data.projectId,
                data.errorDetails
            );
            return {
                success: true,
                message: 'POS Sync Task marked as failed',
                data: result
            };
        } catch (error) {
            return {
                success: false,
                message:
                    error.message || 'Failed to mark POS Sync Task as failed',
                error: error.message,
                status: error.status || 500
            };
        }
    }

    @MessagePattern('pos.sync-tasks.updateProgress')
    async updateProgress(data: {
        id: string;
        userId: string;
        projectId: string;
        processed: number;
        succeeded: number;
        failed: number;
    }) {
        try {
            const result = await this.posSyncTaskService.updateProgress(
                data.id,
                data.userId,
                data.projectId,
                data.processed,
                data.succeeded,
                data.failed
            );
            return {
                success: true,
                message: 'POS Sync Task progress updated successfully',
                data: result
            };
        } catch (error) {
            return {
                success: false,
                message:
                    error.message || 'Failed to update POS Sync Task progress',
                error: error.message,
                status: error.status || 500
            };
        }
    }
}
