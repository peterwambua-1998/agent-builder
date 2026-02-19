import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { EmbeddingModelService } from '../services/embeddingModels.service';
import { IntergrationService } from '../services/myModels';

@Controller()
export class EmbeddingModelController {
    constructor(
        private readonly embeddingModel: EmbeddingModelService,
        private readonly intergration: IntergrationService
    ) {}

    @MessagePattern('test-model')
    async test() {
        return this.intergration.test();
    }

    /**
     * Fetch embedding models (Ollama + external)
     * @pattern get_ollama_models
     */
    @MessagePattern('get_embed_models')
    async getModels(@Payload() payload: { filter: 'local' | 'non-local' }) {
        const filter = payload.filter;
        return this.embeddingModel.getModels(filter);
    }

    /**
     * Set the selected embedding model
     * Expected payload:
     * { name: string, provider: string }
     */
    @MessagePattern('set_embed_model')
    async setEmbedModel(
        @Payload()
        payload: {
            name: string;
            provider: string;
            modelId?: string;
            providerId?: string;
        }
    ) {
        return this.embeddingModel.setEmbeddingLLMModel(payload);
    }

    /**
     * Get current selected model
     */
    @MessagePattern('get_current_embed_model')
    async getCurrentModel() {
        return this.embeddingModel.getEmbeddingLLMModel();
    }

    @MessagePattern('findAllEmbedModelsByProviderId')
    async getAllEmbedModeldByProviderID(payload: { providerId: string }) {
        return this.embeddingModel.findAllModelsByProviderId(
            payload.providerId
        );
    }

    /** Create a new external model */
    @MessagePattern('create_embed_model')
    async createModel(
        @Payload()
        data: {
            name: string;
            provider: string;
            apiKey: string;
            isActive?: boolean;
        }
    ) {
        return this.embeddingModel.createModel(data);
    }

    /** Get a model by ID */
    @MessagePattern('get_embed_model_by_id')
    async getModelById(@Payload() modelId: number) {
        return this.embeddingModel.getModelById(modelId);
    }

    /** Update a model by ID */
    @MessagePattern('update_embed_model')
    async updateModel(
        @Payload()
        payload: {
            modelId: number;
            data: Partial<{
                name: string;
                provider: string;
                apiKey: string;
                isActive: boolean;
            }>;
        }
    ) {
        return this.embeddingModel.updateModel(payload.modelId, payload.data);
    }

    /** Delete a model by ID */
    @MessagePattern('delete_embed_model')
    async deleteModel(@Payload() modelId: number) {
        return this.embeddingModel.deleteModel(modelId);
    }

    /** Set active embedding model (Ollama or external) */
    @MessagePattern('set_active_embed_model')
    async setActiveModel(
        @Payload() model: { name: string; provider: string; modelId?: string }
    ) {
        return this.embeddingModel.setEmbeddingLLMModel(model);
    }
}
