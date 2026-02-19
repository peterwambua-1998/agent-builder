import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { ExternalApiService } from '../services/external-api.service';
import { ExternalApi } from '../database-models/external_api.model';

@Controller()
export class ExternalApiController {
    constructor(private readonly externalApiService: ExternalApiService) {}

    @MessagePattern('external-api.create')
    async create(@Payload() data: Partial<ExternalApi>) {
        return this.externalApiService.create(data);
    }

    @MessagePattern('external-api.findAll')
    async findAll() {
        return this.externalApiService.findAll();
    }

    @MessagePattern('external-api.findOne')
    async findOne(@Payload() id: string) {
        return this.externalApiService.findOne(id);
    }

    @MessagePattern('external-api.update')
    async update(
        @Payload() payload: { id: string; data: Partial<ExternalApi> }
    ) {
        const { id, data } = payload;
        return this.externalApiService.update(id, data);
    }

    @MessagePattern('external-api.delete')
    async delete(@Payload() id: string) {
        await this.externalApiService.delete(id);
        return { message: 'Deleted successfully' };
    }

    @MessagePattern('external-api.findBySlug')
    async findBySlug(@Payload() slug: string) {
        return await this.externalApiService.findBySlug(slug);
    }

    @MessagePattern('external-api.getDescriptionBySlug')
    async getDescriptionBySlug(@Payload() slug: string) {
        console.log(`Fetching description for slug: ${slug}`);
        return await this.externalApiService.getDescriptionBySlug(slug);
    }
}
