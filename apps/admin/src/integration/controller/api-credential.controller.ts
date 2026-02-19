import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { ApiCredentialService } from '../services/api-credential.service';
import { ApiCredential } from '../database-models/api_credential.models';

@Controller()
export class ApiCredentialController {
    constructor(private readonly apiCredentialService: ApiCredentialService) {}

    @MessagePattern('api-credential.create')
    async create(@Payload() data: ApiCredential) {
        return this.apiCredentialService.create(data);
    }

    @MessagePattern('api-credential.findAll')
    async findAll() {
        return this.apiCredentialService.findAll();
    }

    @MessagePattern('api-credential.findById')
    async findById(@Payload() id: string) {
        return this.apiCredentialService.findById(id);
    }

    @MessagePattern('api-credential.findByApiId')
    async findByApiId(@Payload() apiId: string) {
        return this.apiCredentialService.findByApiId(apiId);
    }

    @MessagePattern('api-credential.findByExternalApiSlug')
    async findByExternalApiSlug(@Payload() slug: string) {
        return this.apiCredentialService.findByExternalApiSlug(slug);
    }

    @MessagePattern('api-credential.update')
    async update(
        @Payload() payload: { id: string; data: Partial<ApiCredential> }
    ) {
        const { id, data } = payload;
        return this.apiCredentialService.update(id, data);
    }

    @MessagePattern('api-credential.delete')
    async delete(@Payload() id: string) {
        const deleted = await this.apiCredentialService.delete(id);
        return { deleted };
    }
}
