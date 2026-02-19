import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { LlmProviderService } from '../services/llmProvider.service';
import { LlmProvider } from '../database-models/llmproviders';
import { LlmModel } from '../database-models/llm.provider-models';
import { LlmOptional } from '../database-models/llm-optional.model';
import { CreationAttributes } from 'sequelize';
import { Provider } from '../seed';

@Controller()
export class LlmProviderController {
    constructor(private readonly llmProviderService: LlmProviderService) { }

    // Create LLM Provider
    @MessagePattern('llm_provider.create')
    async createLLMProvider(
        @Payload() data: CreationAttributes<LlmProvider>
    ): Promise<LlmProvider> {
        return this.llmProviderService.createLLMProvider(data);
    }

    // Create LLM Model
    @MessagePattern('llm_model.create')
    async createLLMModel(
        @Payload() data: CreationAttributes<LlmModel>
    ): Promise<LlmModel> {
        return this.llmProviderService.createLLMModel(data);
    }

    // Create LLM Optional Field
    @MessagePattern('llm_optional.create')
    async createLLMOptionalField(
        @Payload() data: CreationAttributes<LlmOptional>
    ): Promise<LlmOptional> {
        return this.llmProviderService.createLLMOptionalField(data);
    }

    // Get Provider by ID
    @MessagePattern('llm_provider.find_by_id')
    async findLLMProviderById(
        @Payload() payload: { id: string; providerName?: string }
    ): Promise<LlmProvider | null> {
        const { id, providerName } = payload;
        return this.llmProviderService.findLLMProviderById(id, providerName);
    }


    // Get Model by ID
    @MessagePattern('llm_model.find_by_id')
    async findLLMModelById(@Payload() id: string): Promise<LlmModel | null> {
        return this.llmProviderService.findLLMModelById(id);
    }

    // Update LLM Provider
    @MessagePattern('llm_provider.update')
    async updateLLMProvider(
        @Payload()
        payload: {
            id: string;
            data: Partial<CreationAttributes<LlmProvider>>;
        }
    ) {
        return this.llmProviderService.updateLLMProvider(
            payload.id,
            payload.data
        );
    }

    // Update LLM Model
    @MessagePattern('llm_model.update')
    async updateLLMModel(
        @Payload()
        payload: {
            id: string;
            data: Partial<CreationAttributes<LlmModel>>;
        }
    ) {
        if (!payload.id || !payload.data) {
            throw new Error('Payload is required to update LLM Model.');
        }
        console.log('Updating LLM Model with payload:', payload);
        return this.llmProviderService.updateLLMModel(payload.id, payload.data);
    }

    // Update LLM Optional Field
    @MessagePattern('llm_optional.update')
    async updateLLMOptionalField(
        @Payload()
        payload: {
            id: string;
            data: Partial<CreationAttributes<LlmOptional>>;
        }
    ) {
        if (!payload.id || !payload.data) {
            throw new Error(
                'Payload is required to update LLM Optional Field.'
            );
        }
        console.log('Updating LLM Optional Field with payload:', payload);
        return this.llmProviderService.updateOptionalFields(
            payload.id,
            payload.data
        );
    }

    // List Models for a Provider
    @MessagePattern('llm_model.list_by_provider')
    async listLLMModels(
        @Payload() payload: { providerId: string; includeInactive?: boolean }
    ): Promise<LlmModel[]> {
        const { providerId, includeInactive } = payload;
        if (!providerId) {
            throw new Error('Provider ID is required to list models.');
        }
        console.log('the provider is ', providerId);
        return this.llmProviderService.listLLMModels(
            providerId,
            includeInactive
        );
    }

    // list optional by provider
    @MessagePattern('llm_optional_by_provider')
    async listLLmOptionals(
        @Payload() payload: { providerId: string }
    ): Promise<LlmOptional | null> {
        const { providerId } = payload;
        if (!providerId) {
            throw new Error('Provider ID is required to list optional fields.');
        }
        return this.llmProviderService.findLLMOptionalFieldByProviderId(
            providerId
        );
    }

    // list all LLM Providers
    @MessagePattern('llm_provider.list')
    async listLLMProviders(
        @Payload() payload: { admin: boolean }
    ): Promise<LlmProvider[]> {
        return this.llmProviderService.listLLMProviders(payload.admin);
    }

    // list provider fields
    @MessagePattern('llm_provider.list_fields')
    async listProviderFields(@Payload() providerId: string) {
        if (!providerId) {
            throw new Error('Provider ID is required to list models.');
        }

        return this.llmProviderService.listProviderFields(providerId);
    }

    // delete provider
    @MessagePattern('llm_provider.delete')
    async deleteLLMProvider(
        @Payload() payload: { providerId: string }
    ): Promise<string | null> {
        const { providerId } = payload;
        if (!providerId) {
            throw new Error('Provider ID is required to delete a provider.');
        }

        return this.llmProviderService.deleteLLMProvider(providerId);
    }

    // delete model
    @MessagePattern('llm_model.delete')
    async deleteLLMModel(
        @Payload() payload: { modelId: string }
    ): Promise<string | null> {
        const { modelId } = payload;
        if (!modelId) {
            throw new Error('Model ID is required to delete a model.');
        }
        return this.llmProviderService.deleteLLMModel(modelId);
    }

    @MessagePattern('llm_optionals.delete')
    async deleteLLMOptionals(
        @Payload() payload: { optionalId: string }
    ): Promise<string | null> {
        const { optionalId } = payload;
        if (!optionalId) {
            throw new Error(
                'Optional ID is required to delete an optional field.'
            );
        }
        return this.llmProviderService.deleteLLMOptionalField(optionalId);
    }

    @MessagePattern('llm_models_get_by_api')
    async getLLMmodelsbyApi(
        @Payload() payload: { apiKey: string; providerName: string }
    ) {
        return this.llmProviderService.getModels(
            payload.providerName,
            payload.apiKey
        );
    }
}
