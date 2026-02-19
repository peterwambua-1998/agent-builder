import { MessagePattern, Payload } from '@nestjs/microservices';
import { PermissionsService } from './permissions.service';
import {
    CreatePermissionDto,
    UpdatePermissionDto
} from 'apps/auth/src/permissions/dto/permission.dto';
import { Controller } from '@nestjs/common';
import { PermissionStatus } from './models/permission.model';

@Controller('permissions')
export class PermissionsController {
    constructor(private readonly permissionsService: PermissionsService) {}
    @MessagePattern('permissions.create')
    create(
        @Payload()
        payload: {
            userId: string;
            name: string;
            category: string;
            resource: string;
            description?: string;
            status?: string;
        }
    ) {
        console.log('Received payload:', payload);

        if (!payload?.userId) {
            throw new Error('User ID is required');
        }

        // Extract userId and create permission DTO from remaining properties
        const { userId, ...createPermissionDto } = payload;

        return this.permissionsService.createPermission(
            createPermissionDto as any,
            userId
        );
    }

    @MessagePattern('permissions.findAll')
    findAll(@Payload('userId') userId: string) {
        if (!userId) {
            throw new Error('User ID is required');
        }
        return this.permissionsService.findAllPermissions(userId);
    }

    @MessagePattern('permissions.findOne')
    findActive(@Payload('userId') userId: string) {
        if (!userId) {
            throw new Error('User ID is required');
        }
        return this.permissionsService.findActivePermissions(userId);
    }

    @MessagePattern('permissions.findByCategory')
    findByCategory(@Payload() payload: { category: string; userId: string }) {
        if (!payload.userId) {
            throw new Error('User ID is required');
        }
        return this.permissionsService.findPermissionsByCategory(
            payload.category,
            payload.userId
        );
    }

    @MessagePattern('permissions.findByResource')
    findByResource(@Payload() payload: { resource: string; userId: string }) {
        if (!payload.userId) {
            throw new Error('User ID is required');
        }
        return this.permissionsService.findPermissionsByResource(
            payload.resource,
            payload.userId
        );
    }

    @MessagePattern('permissions.findOne')
    findOne(@Payload() payload: { id: string; userId: string }) {
        if (!payload.userId) {
            throw new Error('User ID is required');
        }
        return this.permissionsService.findPermissionById(
            payload.id,
            payload.userId
        );
    }

    @MessagePattern('permissions.update')
    update(
        @Payload()
        payload: {
            id: string;
            userId: string;
            data: UpdatePermissionDto;
        }
    ) {
        if (!payload.userId) {
            throw new Error('User ID is required');
        }
        return this.permissionsService.updatePermission(
            payload.id,
            payload.userId,
            payload.data
        );
    }

    @MessagePattern('permissions.updateStatus')
    updateStatus(
        @Payload()
        payload: {
            id: string;
            userId: string;
            status: PermissionStatus;
        }
    ) {
        if (!payload.userId) {
            throw new Error('User ID is required');
        }

        return this.permissionsService.updatePermissionStatus(
            payload.id,
            payload.status,
            payload.userId
        );
    }

    @MessagePattern('permissions.delete')
    delete(@Payload() payload: { id: string; userId: string }) {
        if (!payload.userId) {
            throw new Error('User ID is required');
        }
        return this.permissionsService.deletePermission(
            payload.id,
            payload.userId
        );
    }
}
