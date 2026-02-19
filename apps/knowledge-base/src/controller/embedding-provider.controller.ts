import { Controller, Logger } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';
import { EmbeddingProviderService } from '../services/embedding-provider.service';

@Controller()
export class EmbeddingProviderController {
    private readonly logger = new Logger(EmbeddingProviderController.name);

    constructor(private readonly providerService: EmbeddingProviderService) {}

    /** -----------------------------------
     * Get all providers
     * ----------------------------------- */
    @MessagePattern('get_all_providers')
    async getAllProviders() {
        this.logger.log('Fetching all embedding providers');
        return await this.providerService.findAll();
    }

    /** -----------------------------------
     * Get a single provider by ID
     * ----------------------------------- */
    @MessagePattern('get_provider_by_id')
    async getProviderById(data: { providerId: string }) {
        const { providerId } = data;
        this.logger.log(`Fetching provider by ID: ${providerId}`);
        return await this.providerService.findOne(providerId);
    }

    /** -----------------------------------
     * Create a new provider
     * ----------------------------------- */
    @MessagePattern('create_provider')
    async createProvider(data: any) {
        this.logger.log(`Creating provider: ${data.name}`);
        return await this.providerService.create(data);
    }

    /** -----------------------------------
     * Update an existing provider
     * ----------------------------------- */
    @MessagePattern('update_provider')
    async updateProvider(data: { providerId: string; dto: any }) {
        const { providerId, dto } = data;
        this.logger.log(`Updating provider ID: ${providerId}`);
        return await this.providerService.update(providerId, dto);
    }

    /** -----------------------------------
     * Delete a provider
     * ----------------------------------- */
    @MessagePattern('delete_provider')
    async deleteProvider(data: { providerId: string }) {
        const { providerId } = data;
        this.logger.log(`Deleting provider ID: ${providerId}`);
        return await this.providerService.remove(providerId);
    }
}
