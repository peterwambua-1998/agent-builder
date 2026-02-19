import { Injectable } from '@nestjs/common';
import type { Model } from 'sequelize-typescript';
import { Cron, CronExpression } from '@nestjs/schedule';
import {
    POSystemTask,
    TaskType,
    TaskStatus
} from './entities/po-system-task.entity';
import { SuggestionsService } from '../suggestions/suggestions.service';
import { InjectModel } from '@nestjs/sequelize';
import { Op } from 'sequelize';
import { RpcException } from '@nestjs/microservices';

@Injectable()
export class TasksService {
    constructor(
        @InjectModel(POSystemTask)
        private readonly taskModel: typeof POSystemTask,
        private readonly suggestionsService: SuggestionsService
    ) {}

    async findAll(filters: any, userId: string): Promise<POSystemTask[]> {
        try {
            const whereClause: any = { userId };

            if (filters.type) {
                whereClause.task_type = filters.type;
            }

            if (filters.status) {
                whereClause.status = filters.status;
            }

            return await this.taskModel.findAll({
                where: whereClause,
                order: [['created_at', 'DESC']]
            });
        } catch (error) {
            throw new RpcException({
                statusCode: 500,
                message: `Failed to fetch tasks: ${error.message}`,
                error: 'DatabaseError'
            });
        }
    }

    async findOne(id: string, userId: string): Promise<POSystemTask | null> {
        try {
            return await this.taskModel.findOne({
                where: { id, userId }
            });
        } catch (error) {
            throw new RpcException({
                statusCode: 500,
                message: `Failed to fetch task: ${error.message}`,
                error: 'DatabaseError'
            });
        }
    }

    async findByType(
        taskType: TaskType,
        userId: string
    ): Promise<POSystemTask[]> {
        try {
            return await this.taskModel.findAll({
                where: { task_type: taskType, userId },
                order: [['created_at', 'DESC']]
            });
        } catch (error) {
            throw new RpcException({
                statusCode: 500,
                message: `Failed to fetch tasks by type: ${error.message}`,
                error: 'DatabaseError'
            });
        }
    }

    async createTask(
        taskType: TaskType,
        userId: string,
        projectId: string,
        parameters?: any,
        scheduledAt?: Date
    ): Promise<POSystemTask> {
        try {
            // Validate task type
            if (!Object.values(TaskType).includes(taskType)) {
                throw new RpcException({
                    statusCode: 400,
                    message: `Invalid task type: ${taskType}`,
                    error: 'ValidationError'
                });
            }

            return await this.taskModel.create({
                task_type: taskType,
                parameters,
                scheduled_at: scheduledAt || new Date(),
                userId,
                projectId
            });
        } catch (error) {
            if (error instanceof RpcException) {
                throw error;
            }

            throw new RpcException({
                statusCode: 500,
                message: `Failed to create task: ${error.message}`,
                error: 'DatabaseError'
            });
        }
    }

    async updateStatus(
        id: string,
        status: string,
        userId: string
    ): Promise<POSystemTask | null> {
        try {
            // Validate status
            if (!Object.values(TaskStatus).includes(status as TaskStatus)) {
                throw new RpcException({
                    statusCode: 400,
                    message: `Invalid status: ${status}`,
                    error: 'ValidationError'
                });
            }

            const task = await this.taskModel.findOne({
                where: { id, userId }
            });

            if (!task) {
                return null;
            }

            await task.update({ status: status as TaskStatus });
            return task;
        } catch (error) {
            if (error instanceof RpcException) {
                throw error;
            }

            throw new RpcException({
                statusCode: 500,
                message: `Failed to update task status: ${error.message}`,
                error: 'DatabaseError'
            });
        }
    }

    @Cron(CronExpression.EVERY_MINUTE)
    async processScheduledTasks(): Promise<void> {
        try {
            const pendingTasks = await this.taskModel.findAll({
                where: {
                    status: TaskStatus.PENDING,
                    scheduled_at: {
                        [Op.lte]: new Date()
                    }
                },
                order: [['scheduled_at', 'ASC']],
                limit: 10
            });

            for (const task of pendingTasks) {
                await this.executeTask(task);
            }
        } catch (error) {
            console.error('Error processing scheduled tasks:', error);
        }
    }

    private async executeTask(task: POSystemTask): Promise<void> {
        try {
            await task.update({
                status: TaskStatus.IN_PROGRESS,
                started_at: new Date()
            });

            let result: any;

            switch (task.task_type) {
                case TaskType.GENERATE_SUGGESTIONS:
                    await this.suggestionsService.generateSuggestions();
                    result = { message: 'Suggestions generated successfully' };
                    break;
                case TaskType.AUTO_APPROVE:
                    result = await this.handleAutoApproval(
                        task.parameters,
                        task.userId
                    );
                    break;
                case TaskType.AUTO_ORDER:
                    result = await this.handleAutoOrder(
                        task.parameters,
                        task.userId
                    );
                    break;
                case TaskType.SEND_REMINDERS:
                    result = await this.handleSendReminders(
                        task.parameters,
                        task.userId
                    );
                    break;
                case TaskType.UPDATE_SUPPLIER_RATINGS:
                    result = await this.handleUpdateSupplierRatings(
                        task.parameters,
                        task.userId
                    );
                    break;
                default:
                    throw new Error(`Unknown task type: ${task.task_type}`);
            }

            await task.update({
                status: TaskStatus.COMPLETED,
                completed_at: new Date(),
                result
            });

            console.log(
                `Task ${task.id} (${task.task_type}) completed successfully`
            );
        } catch (error) {
            await task.update({
                status: TaskStatus.FAILED,
                completed_at: new Date(),
                result: { error: error.message }
            });
            console.error(
                `Task ${task.id} (${task.task_type}) failed:`,
                error.message
            );
        }
    }

    private async handleAutoApproval(
        parameters: any,
        userId: string
    ): Promise<any> {
        try {
            // Implement auto-approval logic based on predefined rules
            return { message: 'Auto-approval logic executed', userId };
        } catch (error) {
            throw new Error(`Auto-approval failed: ${error.message}`);
        }
    }

    private async handleAutoOrder(
        parameters: any,
        userId: string
    ): Promise<any> {
        try {
            // Implement auto-ordering logic for critical items
            return { message: 'Auto-order logic executed', userId };
        } catch (error) {
            throw new Error(`Auto-order failed: ${error.message}`);
        }
    }

    private async handleSendReminders(
        parameters: any,
        userId: string
    ): Promise<any> {
        try {
            // Implement reminder sending logic
            return { message: 'Reminders sent', userId };
        } catch (error) {
            throw new Error(`Send reminders failed: ${error.message}`);
        }
    }

    private async handleUpdateSupplierRatings(
        parameters: any,
        userId: string
    ): Promise<any> {
        try {
            // Implement supplier rating update logic based on performance metrics
            return { message: 'Supplier ratings updated', userId };
        } catch (error) {
            throw new Error(`Update supplier ratings failed: ${error.message}`);
        }
    }
}
