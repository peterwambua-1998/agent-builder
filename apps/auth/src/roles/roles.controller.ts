import { MessagePattern } from '@nestjs/microservices';
import { RolesService } from './roles.service';
import { RpcException } from '@nestjs/microservices';
import { Controller, Logger } from '@nestjs/common';
import type {
    CreateRoleDto,
    UpdateRoleDto
} from 'apps/auth/src/roles/dto/role.dto';
import type { RoleStatus } from './models/role.model';

@Controller()
export class RolesController {
    private readonly logger = new Logger(RolesController.name);
    constructor(private readonly rolesService: RolesService) {}

    @MessagePattern('roles.create')
    async create(payload: { userId: string; data: CreateRoleDto }) {
        try {
            if (!payload) {
                throw new RpcException({
                    statusCode: 400,
                    message: 'Payload is required',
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
            if (!payload.data) {
                throw new RpcException({
                    statusCode: 400,
                    message: 'Role data is required',
                    error: 'BadRequest'
                });
            }
            this.logger.log(
                'Creating role with payload:',
                JSON.stringify(payload, null, 2)
            );
            this.logger.log(
                'Role data:',
                JSON.stringify(payload.data, null, 2)
            );
            return await this.rolesService.createRole(
                payload.data,
                payload.userId
            );
        } catch (error) {
            this.logger.error('Error creating role:', error);
            throw new RpcException({
                statusCode: error.status || 500,
                message: error.message || 'Internal server error',
                error: error.name || 'UnknownError'
            });
        }
    }

    @MessagePattern('roles.findAll')
    async findAll(payload: { userId: string }) {
        try {
            if (!payload) {
                throw new RpcException({
                    statusCode: 400,
                    message: 'Payload is required',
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

            return await this.rolesService.findAllRoles(payload.userId);
        } catch (error) {
            this.logger.error('Error finding all roles:', error);
            throw new RpcException({
                statusCode: error.status || 500,
                message: error.message || 'Internal server error',
                error: error.name || 'UnknownError'
            });
        }
    }

    @MessagePattern('roles.findActive')
    async findActive(userId: string) {
        try {
            if (!userId) {
                throw new RpcException({
                    statusCode: 400,
                    message: 'User ID is required',
                    error: 'BadRequest'
                });
            }
            return await this.rolesService.findActiveRoles(userId);
        } catch (error) {
            this.logger.error('Error finding active roles:', error);
            throw new RpcException({
                statusCode: error.status || 500,
                message: error.message || 'Internal server error',
                error: error.name || 'UnknownError'
            });
        }
    }

    @MessagePattern('roles.findOne')
    async findOne(payload: { id: string; userId: string }) {
        try {
            if (!payload?.id) {
                throw new RpcException({
                    statusCode: 400,
                    message: 'Role ID is required',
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
            return await this.rolesService.findRoleById(
                payload.id,
                payload.userId
            );
        } catch (error) {
            this.logger.error('Error finding role by ID:', error);
            throw new RpcException({
                statusCode: error.status || 500,
                message: error.message || 'Internal server error',
                error: error.name || 'UnknownError'
            });
        }
    }

    @MessagePattern('roles.update')
    async update(payload: {
        id: string;
        userId: string;
        data: UpdateRoleDto;
        projectId: string;
    }) {
        try {
            if (!payload?.id) {
                throw new RpcException({
                    statusCode: 400,
                    message: 'Role ID is required',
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
                `Updating role ${payload.id} with data:`,
                payload.data
            );
            return await this.rolesService.updateRole(
                payload.id,
                payload.userId,
                payload.projectId,
                payload.data
            );
        } catch (error) {
            this.logger.error('Error updating role:', error);
            throw new RpcException({
                statusCode: error.status || 500,
                message: error.message || 'Internal server error',
                error: error.name || 'UnknownError'
            });
        }
    }

    @MessagePattern('roles.updateStatus')
    async updateStatus(payload: {
        id: string;
        userId: string;
        status: RoleStatus;
    }) {
        try {
            if (!payload?.id) {
                throw new RpcException({
                    statusCode: 400,
                    message: 'Role ID is required',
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
                `Updating role status for ${payload.id} to ${payload.status}`
            );
            return await this.rolesService.updateRoleStatus(
                payload.id,
                payload.status,
                payload.userId
            );
        } catch (error) {
            this.logger.error('Error updating role status:', error);
            throw new RpcException({
                statusCode: error.status || 500,
                message: error.message || 'Internal server error',
                error: error.name || 'UnknownError'
            });
        }
    }

    @MessagePattern('roles.delete')
    async delete(payload: { id: string; userId: string }) {
        try {
            if (!payload?.id) {
                throw new RpcException({
                    statusCode: 400,
                    message: 'Role ID is required',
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
            this.logger.log(`Deleting role: ${payload.id}`);
            await this.rolesService.deleteRole(payload.id, payload.userId);
            return { success: true, message: 'Role deleted successfully' };
        } catch (error) {
            this.logger.error('Error deleting role:', error);
            throw new RpcException({
                statusCode: error.status || 500,
                message: error.message || 'Internal server error',
                error: error.name || 'UnknownError'
            });
        }
    }
}
