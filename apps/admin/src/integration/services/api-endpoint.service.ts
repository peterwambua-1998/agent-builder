import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { ApiEndpoint } from '../database-models/api_endpoint.model';
import { CreationAttributes } from 'sequelize';

@Injectable()
export class ApiEndpointService {
    constructor(
        @InjectModel(ApiEndpoint)
        private readonly apiEndpointModel: typeof ApiEndpoint
    ) {}

    async create(data: CreationAttributes<ApiEndpoint>): Promise<ApiEndpoint> {
        return this.apiEndpointModel.create(data);
    }

    async findAll(): Promise<ApiEndpoint[]> {
        return this.apiEndpointModel.findAll({ include: { all: true } });
    }

    async findById(id: string): Promise<ApiEndpoint | null> {
        return this.apiEndpointModel.findByPk(id);
    }

    async findByApiId(apiId: string): Promise<ApiEndpoint[]> {
        return this.apiEndpointModel.findAll({ where: { apiId } });
    }

    async update(
        id: string,
        updates: Partial<CreationAttributes<ApiEndpoint>>
    ): Promise<ApiEndpoint> {
        const apiEndpoint = await this.apiEndpointModel.findByPk(id);
        if (!apiEndpoint) {
            throw new Error(`API Endpoint with id ${id} not found`);
        }
        return apiEndpoint.update(updates);
    }

    async delete(id: string): Promise<number> {
        return this.apiEndpointModel.destroy({ where: { id } });
    }
}
