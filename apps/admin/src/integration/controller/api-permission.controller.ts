import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { ApiPermissionService } from '../services/api_permission.service';
import { ApiPermission } from '../database-models/api_permission.model';

@Controller()
export class ApiPermissionController {
    constructor(private readonly apiPermissionService: ApiPermissionService) {}

    @MessagePattern('api-permission.create')
    async create(@Payload() data: ApiPermission) {
        console.log('Creating API permission:', data);
        return this.apiPermissionService.create(data);
    }

    @MessagePattern('api-permission.findAll')
    async findAll() {
        return this.apiPermissionService.findAll();
    }

    @MessagePattern('api-permission.findById')
    async findById(@Payload() id: string) {
        return this.apiPermissionService.findById(id);
    }

    @MessagePattern('api-permission.findByApiId')
    async findByApiId(@Payload() apiId: string) {
        return this.apiPermissionService.findByApiId(apiId);
    }

    @MessagePattern('api-permission.update')
    async update(
        @Payload() payload: { id: string; updates: Partial<ApiPermission> }
    ) {
        const { id, updates } = payload;
        return this.apiPermissionService.update(id, updates);
    }

    @MessagePattern('api-permission.delete')
    async delete(@Payload() id: string) {
        const success = await this.apiPermissionService.delete(id);
        return { deleted: success };
    }

    @MessagePattern('api-permission.getAllScopesBySlug')
    async getAllScopesBySlug(@Payload() slug: string) {
        return await this.apiPermissionService.getAllScopesBySlug(slug);
    }
}
