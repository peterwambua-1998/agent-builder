import { MessagePattern, Payload, RpcException } from '@nestjs/microservices';
import { DepartmentsService } from './departments.service';

import { Controller, Logger } from '@nestjs/common';
import {
    CreateDepartmentDto,
    UpdateDepartmentDto
} from 'apps/auth/src/departments/dto/department.dto';
import { DepartmentStatus } from './models/department.model';

@Controller()
export class DepartmentsController {
    private readonly logger = new Logger(DepartmentsController.name);

    constructor(private readonly departmentsService: DepartmentsService) {}

    @MessagePattern('departments.create')
    async create(
        @Payload() payload: { userId: string; data: CreateDepartmentDto }
    ) {
        try {
            if (!payload.userId) {
                throw new RpcException({
                    statusCode: 400,
                    message: 'User ID is required',
                    error: 'BadRequest'
                });
            }
            this.logger.log('Creating department:', payload.data);
            return await this.departmentsService.createDepartment(
                payload.data,
                payload.userId
            );
        } catch (error) {
            this.logger.error('Error creating department:', error);
            throw new RpcException({
                statusCode: error.status || 500,
                message: error.message || 'Internal server error',
                error: error.name || 'UnknownError'
            });
        }
    }

    @MessagePattern('departments.findAll')
    async findAll(@Payload('userId') userId: string) {
        try {
            if (!userId) {
                throw new RpcException({
                    statusCode: 400,
                    message: 'User ID is required',
                    error: 'BadRequest'
                });
            }
            return await this.departmentsService.findAllDepartments(userId);
        } catch (error) {
            this.logger.error('Error finding all departments:', error);
            throw new RpcException({
                statusCode: error.status || 500,
                message: error.message || 'Internal server error',
                error: error.name || 'UnknownError'
            });
        }
    }

    @MessagePattern('departments.findOne')
    async findOne(@Payload() payload: { id: string; userId: string }) {
        try {
            if (!payload?.id) {
                throw new RpcException({
                    statusCode: 400,
                    message: 'Department ID is required',
                    error: 'BadRequest'
                });
            }
            if (!payload.userId) {
                throw new RpcException({
                    statusCode: 400,
                    message: 'User ID is required',
                    error: 'BadRequest'
                });
            }
            return await this.departmentsService.findDepartmentById(
                payload.id,
                payload.userId
            );
        } catch (error) {
            this.logger.error('Error finding department by ID:', error);
            throw new RpcException({
                statusCode: error.status || 500,
                message: error.message || 'Internal server error',
                error: error.name || 'UnknownError'
            });
        }
    }

    @MessagePattern('departments.update')
    async update(
        @Payload()
        payload: {
            id: string;
            userId: string;
            data: UpdateDepartmentDto;
        }
    ) {
        try {
            if (!payload?.id) {
                throw new RpcException({
                    statusCode: 400,
                    message: 'Department ID is required',
                    error: 'BadRequest'
                });
            }
            if (!payload.userId) {
                throw new RpcException({
                    statusCode: 400,
                    message: 'User ID is required',
                    error: 'BadRequest'
                });
            }
            if (!payload?.data || Object.keys(payload.data).length === 0) {
                throw new RpcException({
                    statusCode: 400,
                    message: 'Update data is required and cannot be empty',
                    error: 'BadRequest'
                });
            }
            this.logger.log(
                `Updating department ${payload.id} with data:`,
                payload.data
            );
            return await this.departmentsService.updateDepartment(
                payload.id,
                payload.userId,
                payload.data
            );
        } catch (error) {
            this.logger.error('Error updating department:', error);
            throw new RpcException({
                statusCode: error.status || 500,
                message: error.message || 'Internal server error',
                error: error.name || 'UnknownError'
            });
        }
    }

    @MessagePattern('departments.updateStatus')
    async updateStatus(
        @Payload()
        payload: {
            id: string;
            userId: string;
            status: DepartmentStatus;
        }
    ) {
        try {
            if (!payload?.id) {
                throw new RpcException({
                    statusCode: 400,
                    message: 'Department ID is required',
                    error: 'BadRequest'
                });
            }
            if (!payload.userId) {
                throw new RpcException({
                    statusCode: 400,
                    message: 'User ID is required',
                    error: 'BadRequest'
                });
            }
            if (!payload?.status) {
                throw new RpcException({
                    statusCode: 400,
                    message: 'Status is required',
                    error: 'BadRequest'
                });
            }
            this.logger.log(
                `Updating department status for ${payload.id} to ${payload.status}`
            );
            return await this.departmentsService.updateDepartmentStatus(
                payload.id,
                payload.status,
                payload.userId
            );
        } catch (error) {
            this.logger.error('Error updating department status:', error);
            throw new RpcException({
                statusCode: error.status || 500,
                message: error.message || 'Internal server error',
                error: error.name || 'UnknownError'
            });
        }
    }

    @MessagePattern('departments.delete')
    async delete(@Payload() payload: { id: string; userId: string }) {
        try {
            if (!payload?.id) {
                throw new RpcException({
                    statusCode: 400,
                    message: 'Department ID is required',
                    error: 'BadRequest'
                });
            }
            if (!payload.userId) {
                throw new RpcException({
                    statusCode: 400,
                    message: 'User ID is required',
                    error: 'BadRequest'
                });
            }
            this.logger.log(`Deleting department: ${payload.id}`);
            await this.departmentsService.deleteDepartment(
                payload.id,
                payload.userId
            );
            return {
                success: true,
                message: 'Department deleted successfully'
            };
        } catch (error) {
            this.logger.error('Error deleting department:', error);
            throw new RpcException({
                statusCode: error.status || 500,
                message: error.message || 'Internal server error',
                error: error.name || 'UnknownError'
            });
        }
    }
}
