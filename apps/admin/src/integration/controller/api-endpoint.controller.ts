import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { ApiEndpointService } from '../services/api-endpoint.service';
import { ApiEndpoint } from '../database-models/api_endpoint.model';

@Controller()
export class ApiEndpointController {
    constructor(private readonly apiEndpount: ApiEndpointService) {}

    @MessagePattern('api-endpoint.create')
    async create(@Payload() data: ApiEndpoint) {
        return this.apiEndpount.create(data);
    }

    @MessagePattern('api-endpoint.findAll')
    async findAll() {
        return this.apiEndpount.findAll();
    }

    @MessagePattern('api-endpoint.findById')
    async findById(@Payload() id: string) {
        return this.apiEndpount.findById(id);
    }

    @MessagePattern('api-endpoint.update')
    async update(
        @Payload() payload: { id: string; updates: Partial<ApiEndpoint> }
    ) {
        const { id, updates } = payload;
        return this.apiEndpount.update(id, updates);
    }

    @MessagePattern('api-endpoint.delete')
    async delete(@Payload() id: string) {
        const success = await this.apiEndpount.delete(id);
        return { deleted: success };
    }

    @MessagePattern('api-endpoint.findByApiId')
    async findByApiId(@Payload() apiId: string) {
        return this.apiEndpount.findByApiId(apiId);
    }

    // API PERMISSION
}
