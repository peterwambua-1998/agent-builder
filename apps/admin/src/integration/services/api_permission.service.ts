import { InjectModel } from '@nestjs/sequelize';
import { ApiPermission } from '../database-models/api_permission.model';
import { ExternalApi } from '../database-models/external_api.model';
import { Injectable } from '@nestjs/common';
import { CreationAttributes } from 'sequelize';
import { ExternalApiService } from './external-api.service';

@Injectable()
export class ApiPermissionService {
    constructor(
        @InjectModel(ApiPermission)
        private readonly apiPermissionModel: typeof ApiPermission,
        @InjectModel(ExternalApi)
        private readonly externalApiModel: typeof ExternalApi,
        private readonly externalApiService: ExternalApiService
    ) {}
    /**
     * Create a new API permission
     */
    async create(data: CreationAttributes<ApiPermission>) {
        console.log(data, 'creating API permission');
        return this.apiPermissionModel.create(data);
    }

    /**
     * Get all API permissions
     */
    async findAll(): Promise<ApiPermission[]> {
        return this.apiPermissionModel.findAll({
            include: [this.externalApiModel]
        });
    }

    /**
     * Get a specific API permission by ID
     */
    async findById(id: string): Promise<ApiPermission | null> {
        return this.apiPermissionModel.findByPk(id, {
            include: [this.externalApiModel]
        });
    }

    /**
     * Get API permissions by API ID
     */
    async findByApiId(apiId: string): Promise<ApiPermission[]> {
        console.log(`Finding API permissions for API ID: ${apiId}`);
        const result = await this.apiPermissionModel.findAll({
            where: { apiId }
        });
        console.log(`Found ${result} permissions for API ID: ${apiId}`);
        return result;
    }

    /**
     * Update an existing API permission
     */
    async update(
        id: string,
        updates: Partial<ApiPermission>
    ): Promise<ApiPermission | null> {
        const permission = await this.apiPermissionModel.findByPk(id);
        if (!permission) {
            throw new Error(`API Permission with ID ${id} not found`);
        }

        await permission.update(updates);
        return permission;
    }

    // find by external api slug
    async getAllScopesBySlug(slug: string): Promise<string[]> {
        const external_api = await this.externalApiService.findBySlug(slug);
        if (!external_api) {
            throw new Error(`External API with slug ${slug} not found`);
        }
        const permissions = await this.apiPermissionModel.findAll({
            where: { apiId: external_api.id, requiredForEndpoints: true }
        });
        return permissions.map((permission) => permission.oauthScope || '');
    }

    /**
     * Delete an API permission by ID
     */
    async delete(id: string): Promise<boolean> {
        const count = await this.apiPermissionModel.destroy({ where: { id } });
        return count > 0;
    }
}
