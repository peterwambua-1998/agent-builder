import { Injectable, Logger } from '@nestjs/common';
import { PosSyncTask } from '../models/pos-sync-task.model';
import type {
    CreatePosSyncTaskDto,
    UpdatePosSyncTaskDto
} from '../dto/pos-sync-task.dto';
import {
    PosSyncTaskNotFoundException,
    SyncTaskAlreadyRunningException
} from '../exceptions/pos.exceptions';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class PosSyncTaskService {
    private readonly logger = new Logger(PosSyncTaskService.name);

    constructor(
        @InjectModel(PosSyncTask)
        private readonly posSyncTaskModel: typeof PosSyncTask
    ) {}

    async create(
        createDto: CreatePosSyncTaskDto,
        userId: string,
        projectId: string
    ): Promise<PosSyncTask> {
        try {
            const task = await this.posSyncTaskModel.create({
                ...createDto,
                userId,
                projectId
            } as any);

            this.logger.log(
                `Created POS Sync Task (ID: ${task.id}) - Type: ${task.task_type}`
            );
            return task;
        } catch (error) {
            this.logger.error(
                `Failed to create POS Sync Task: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    async findAll(
        userId: string,
        projectId: string,
        subscriberPosConfigId?: string,
        taskType?: string
    ): Promise<PosSyncTask[]> {
        try {
            const whereClause: any = { userId, projectId };
            if (subscriberPosConfigId) {
                whereClause.subscriber_pos_config_id = subscriberPosConfigId;
            }
            if (taskType) {
                whereClause.task_type = taskType;
            }

            return await this.posSyncTaskModel.findAll({
                where: whereClause,
                include: ['subscriber_pos_config'],
                order: [['created_at', 'DESC']]
            });
        } catch (error) {
            this.logger.error(
                `Failed to fetch POS Sync Tasks: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    async findOne(
        id: string,
        userId: string,
        projectId: string
    ): Promise<PosSyncTask> {
        try {
            const task = await this.posSyncTaskModel.findOne({
                where: { id, userId, projectId },
                include: ['subscriber_pos_config']
            });

            if (!task) {
                throw new PosSyncTaskNotFoundException(id);
            }

            return task;
        } catch (error) {
            this.logger.error(
                `Failed to fetch POS Sync Task ${id}: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    async update(
        id: string,
        updateDto: UpdatePosSyncTaskDto,
        userId: string,
        projectId: string
    ): Promise<PosSyncTask> {
        try {
            const task = await this.findOne(id, userId, projectId);
            await task.update(updateDto as any); // Cast to any to avoid type issues with optional fields
            this.logger.log(`Updated POS Sync Task (ID: ${id})`);
            return task;
        } catch (error) {
            this.logger.error(
                `Failed to update POS Sync Task ${id}: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    async remove(id: string, userId: string, projectId: string): Promise<void> {
        try {
            const task = await this.findOne(id, userId, projectId);
            await task.destroy();
            this.logger.log(`Deleted POS Sync Task (ID: ${id})`);
        } catch (error) {
            this.logger.error(
                `Failed to delete POS Sync Task ${id}: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    async startTask(
        id: string,
        userId: string,
        projectId: string
    ): Promise<PosSyncTask> {
        try {
            const task = await this.findOne(id, userId, projectId);

            if (task.status === 'Processing') {
                throw new SyncTaskAlreadyRunningException(id);
            }

            await task.update({
                status: 'Processing',
                started_at: new Date()
            });

            this.logger.log(`Started POS Sync Task (ID: ${id})`);
            return task;
        } catch (error) {
            this.logger.error(
                `Failed to start POS Sync Task ${id}: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    async completeTask(
        id: string,
        userId: string,
        projectId: string,
        resultSummary?: any
    ): Promise<PosSyncTask> {
        try {
            const task = await this.findOne(id, userId, projectId);
            await task.update({
                status: 'Completed',
                completed_at: new Date(),
                result_summary: resultSummary
            });

            this.logger.log(`Completed POS Sync Task (ID: ${id})`);
            return task;
        } catch (error) {
            this.logger.error(
                `Failed to complete POS Sync Task ${id}: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    async failTask(
        id: string,
        userId: string,
        projectId: string,
        errorDetails: string
    ): Promise<PosSyncTask> {
        try {
            const task = await this.findOne(id, userId, projectId);
            await task.update({
                status: 'Failed',
                completed_at: new Date(),
                error_details: errorDetails
            });

            this.logger.log(`Failed POS Sync Task (ID: ${id})`);
            return task;
        } catch (error) {
            this.logger.error(
                `Failed to fail POS Sync Task ${id}: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    async updateProgress(
        id: string,
        userId: string,
        projectId: string,
        processed: number,
        succeeded: number,
        failed: number
    ): Promise<PosSyncTask> {
        try {
            const task = await this.findOne(id, userId, projectId);
            await task.update({
                items_processed: processed,
                items_succeeded: succeeded,
                items_failed: failed
            });

            return task;
        } catch (error) {
            this.logger.error(
                `Failed to update progress for POS Sync Task ${id}: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }
}
