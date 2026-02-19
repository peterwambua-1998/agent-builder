import { Controller } from '@nestjs/common';
import { MessagePattern, RpcException } from '@nestjs/microservices';
import { TasksService } from './tasks.service';

@Controller()
export class TasksController {
    constructor(private readonly tasksService: TasksService) {}

    @MessagePattern('smartpurchase.tasks.findAll')
    async findAll(
        payload: any & {
            userId: string;
            authorization?: string;
            type?: string;
            status?: string;
        }
    ) {
        try {
            // Extract the userId and authorization from the flat payload
            const { userId, authorization, type, status, ...rest } = payload;

            const filters: any = {};
            if (type) filters.type = type;
            if (status) filters.status = status;

            return await this.tasksService.findAll(filters, userId);
        } catch (error) {
            throw new RpcException({
                statusCode: error.status || 500,
                message: error.message || 'Failed to fetch tasks',
                error: error.name || 'InternalServerError'
            });
        }
    }

    @MessagePattern('smartpurchase.tasks.create')
    async create(
        payload: any & {
            userId: string;
            authorization?: string;
            projectId?: string;
            task_type: string;
            parameters?: any;
            scheduled_at?: string;
        }
    ) {
        try {
            // Extract the userId and authorization from the flat payload
            const {
                userId,
                authorization,
                projectId,
                task_type,
                parameters,
                scheduled_at,
                ...rest
            } = payload;

            // Validate required fields
            if (!task_type) {
                throw new RpcException({
                    statusCode: 400,
                    message: 'task_type is required',
                    error: 'BadRequest'
                });
            }

            return await this.tasksService.createTask(
                task_type,
                userId,
                projectId,
                parameters,
                scheduled_at ? new Date(scheduled_at) : undefined
            );
        } catch (error) {
            if (error instanceof RpcException) {
                throw error;
            }

            throw new RpcException({
                statusCode: error.status || 500,
                message: error.message || 'Failed to create task',
                error: error.name || 'InternalServerError'
            });
        }
    }

    @MessagePattern('smartpurchase.tasks.findOne')
    async findOne(
        payload: any & { userId: string; authorization?: string; id: string }
    ) {
        try {
            // Extract the userId and authorization from the flat payload
            const { userId, authorization, id, ...rest } = payload;

            if (!id) {
                throw new RpcException({
                    statusCode: 400,
                    message: 'Task ID is required',
                    error: 'BadRequest'
                });
            }

            const task = await this.tasksService.findOne(id, userId);

            if (!task) {
                throw new RpcException({
                    statusCode: 404,
                    message: `Task with ID ${id} not found`,
                    error: 'NotFound'
                });
            }

            return task;
        } catch (error) {
            if (error instanceof RpcException) {
                throw error;
            }

            throw new RpcException({
                statusCode: error.status || 500,
                message: error.message || 'Failed to fetch task',
                error: error.name || 'InternalServerError'
            });
        }
    }

    @MessagePattern('smartpurchase.tasks.updateStatus')
    async updateStatus(
        payload: any & {
            userId: string;
            authorization?: string;
            id: string;
            status: string;
        }
    ) {
        try {
            // Extract the userId and authorization from the flat payload
            const { userId, authorization, id, status, ...rest } = payload;

            if (!id) {
                throw new RpcException({
                    statusCode: 400,
                    message: 'Task ID is required',
                    error: 'BadRequest'
                });
            }
            if (!status) {
                throw new RpcException({
                    statusCode: 400,
                    message: 'Status is required',
                    error: 'BadRequest'
                });
            }

            const task = await this.tasksService.updateStatus(
                id,
                status,
                userId
            );

            if (!task) {
                throw new RpcException({
                    statusCode: 404,
                    message: `Task with ID ${id} not found`,
                    error: 'NotFound'
                });
            }

            return task;
        } catch (error) {
            if (error instanceof RpcException) {
                throw error;
            }

            throw new RpcException({
                statusCode: error.status || 500,
                message: error.message || 'Failed to update task status',
                error: error.name || 'InternalServerError'
            });
        }
    }
}
