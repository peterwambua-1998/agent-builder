import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { InjectModel } from '@nestjs/sequelize';
import { EmbeddingLLMmodel } from '../models/embedding.model';
import { EMBED_MODELS } from '../seed/embedModel.seed';
import { EmbeddingProviderService } from './embedding-provider.service';
import {
    EMBEDDING_PROVIDER_SEED,
    providersIconUrl
} from '../seed/embedProvider.seed';
import { EmbeddingProvider } from '../models/embeddingllMProvider.model';
import { OllamaModel } from '../models/ollama-models';

@Injectable()
export class EmbeddingModelService {
    private readonly logger = new Logger(EmbeddingModelService.name);
    private embedModel: {
        name: string;
        provider: string;
        modelId?: string;
        apiKey?: string;
    } | null = null;

    constructor(
        private readonly httpService: HttpService,
        @InjectModel(EmbeddingLLMmodel)
        private readonly embeddingllmModel: typeof EmbeddingLLMmodel,
        @InjectModel(EmbeddingProvider)
        private readonly embeddingProvider: typeof EmbeddingProvider,
        private readonly embeddingProviderService: EmbeddingProviderService,
        @InjectModel(OllamaModel)
        private readonly ollamaModelRepo: typeof OllamaModel
    ) {}

    /** Centralized error handler */
    private _handleError(error: any, context: string) {
        this.logger.error(
            `Error in ${context}`,
            error.stack || error.message || error
        );
        throw new Error(`EmbeddingModelService: ${context} failed`);
    }

    /** Fetch Ollama + external models */
    async getModels(filter: 'non-local' | 'local' | 'all' = 'all') {
        this.logger.log(`Fetching models with filter: ${filter}`);
        try {
            let ollamaList: { name: string; provider: string }[] = [];
            let externalList: {
                name: string;
                provider: string;
                isActive: boolean;
                apiKey?: string;
            }[] = [];

            const isEmbed = (model: any) => {
                const name = model.name.toLowerCase();
                return (
                    name.includes('embed') ||
                    name.includes('embedding') ||
                    model.details?.families?.includes('nomic-bert') ||
                    model.details?.family?.includes('bert')
                );
            };

            if (filter === 'local' || filter === 'all') {
                const res = await firstValueFrom(
                    this.httpService.get('http://localhost:11434/api/tags')
                );
                const models = res?.data?.models || [];
                ollamaList = models
                    .filter(isEmbed)
                    .map((m: any) => ({ name: m.name, provider: 'ollama' }));
            }

            if (filter === 'non-local' || filter === 'all') {
                const dbModels = await this.embeddingllmModel.findAll();
                externalList = dbModels.map((m) => ({
                    name: m.name,
                    provider: m.provider.name,
                    isActive: m.isActive,
                    apiKey: m.provider.apiKey
                }));
            }

            this.logger.log(
                `Fetched ${ollamaList.length + externalList.length} models`
            );
            return [...ollamaList, ...externalList];
        } catch (error) {
            this._handleError(error, 'getModels');
        }
    }

    /** Deactivate all models and activate selected by ID */
    async setActive(modelData: {
        modelId?: string;
        providerId?: string;
        modelName?: string;
    }) {
        const { modelId, providerId, modelName } = modelData;

        this.logger.log(
            `Activating model (providerId: ${providerId ?? 'ollama'}) - ID: ${modelId ?? 'N/A'} Name: ${modelName ?? 'N/A'}`
        );

        try {
            // Deactivate ALL providers
            await this.embeddingllmModel.update(
                { isActive: false },
                { where: { isActive: true } }
            );

            await this.ollamaModelRepo.update(
                { isActive: false },
                { where: { isActive: true } }
            );

            let count = 0;

            // ✓ If providerId is present → this is an EXTERNAL MODEL
            if (providerId) {
                [count] = await this.embeddingllmModel.update(
                    { isActive: true },
                    { where: { id: modelId } }
                );

                if (count === 0) {
                    this.logger.warn(
                        `External provider model not found with ID: ${modelId}`
                    );
                    return false;
                }
            }

            // ✓ If providerId is NOT present → this is an OLLAMA MODEL
            else {
                [count] = await this.ollamaModelRepo.update(
                    { isActive: true },
                    { where: { name: modelName } }
                );

                if (count === 0) {
                    this.logger.warn(
                        `Ollama model not found with name: ${modelName}`
                    );
                    return false;
                }
            }

            this.logger.log(`Model activation succeeded.`);
            return true;
        } catch (error) {
            this._handleError(error, 'setActive');
        }
    }

    async findAllModelsByProviderId(providerId: string) {
        try {
            const models = await this.embeddingllmModel.findAll({
                where: { providerId }
            });

            this.logger.log(
                `Found ${models.length} models for provider ID: ${providerId}`
            );
            return models;
        } catch (error) {
            this._handleError(error, 'findAllModelsByProviderId');
        }
    }

    /** Set active model (Ollama or external) */
    async setEmbeddingLLMModel(model: {
        name: string;
        provider: string;
        modelId?: string;
        providerId?: string;
    }) {
        this.logger.log(
            `Setting embedding model: ${model.name} (${model.provider})`
        );

        try {
            const { name, provider, modelId, providerId } = model;
            let apiKey: string | undefined;

            // --- CASE 1: External provider model ---
            if (provider !== 'ollama' && modelId && providerId) {
                const isSet = await this.setActive({ modelId, providerId });

                if (!isSet) {
                    this.logger.warn(
                        `Failed to activate external model ID: ${modelId}`
                    );
                    return 'Failed to set embedding model';
                }

                // Load API key for external provider
                const providerData =
                    await this.embeddingProviderService.findOne(providerId);
                apiKey = providerData?.apiKey;
            }

            // --- CASE 2: OLLAMA MODEL ----
            if (provider === 'ollama') {
                const isSet = await this.setActive({ modelName: name });

                if (!isSet) {
                    this.logger.warn(
                        `Failed to activate Ollama model: ${name}`
                    );
                    return 'Failed to set embedding model';
                }
            }

            // --- Update in-memory active model ---
            this.embedModel = { name, provider, modelId, apiKey };

            this.logger.log(
                `Embedding model set: ${name} (provider: ${provider})`
            );
            return 'Embedding model set successfully';
        } catch (error) {
            this._handleError(error, 'setEmbeddingLLMModel');
        }
    }

    /** Get currently active model */
    async getEmbeddingLLMModel() {
        this.logger.log(`Getting currently active embedding model`);
        try {
            const model = this.embedModel;
            if (!model?.modelId) return model;

            const dbModel = await this.embeddingllmModel.findOne({
                where: { id: model.modelId }
            });
            if (!dbModel) return null;

            return {
                name: dbModel.name,
                provider: dbModel.provider.name,
                apiKey: dbModel.provider.apiKey
            };
        } catch (error) {
            this._handleError(error, 'getEmbeddingLLMModel');
        }
    }

    /** CRUD Operations */

    async createModel(data: {
        name: string;
        provider: string;
        apiKey: string;
        isActive?: boolean;
    }) {
        this.logger.log(`Creating embedding model: ${data.name}`);
        try {
            const model = await this.embeddingllmModel.create(data);
            this.logger.log(`Created embedding model: ${model.name}`);
            return model;
        } catch (error) {
            this._handleError(error, 'createModel');
        }
    }

    async getModelById(modelId: number) {
        this.logger.log(`Fetching model by ID: ${modelId}`);
        try {
            return await this.embeddingllmModel.findOne({
                where: { id: modelId }
            });
        } catch (error) {
            this._handleError(error, 'getModelById');
        }
    }

    async updateModel(
        modelId: number,
        data: Partial<{
            name: string;
            provider: string;
            apiKey: string;
            isActive: boolean;
        }>
    ) {
        this.logger.log(`Updating model ID: ${modelId}`);
        try {
            const [count] = await this.embeddingllmModel.update(data, {
                where: { id: modelId }
            });
            if (count === 0) {
                this.logger.warn(`No model updated for ID: ${modelId}`);
                return null;
            }
            this.logger.log(`Updated model ID: ${modelId}`);
            return this.getModelById(modelId);
        } catch (error) {
            this._handleError(error, 'updateModel');
        }
    }

    async deleteModel(modelId: number) {
        this.logger.log(`Deleting model ID: ${modelId}`);
        try {
            const deleted = await this.embeddingllmModel.destroy({
                where: { id: modelId }
            });
            this.logger.log(
                `Delete ${deleted > 0 ? 'succeeded' : 'failed'} for model ID: ${modelId}`
            );
            return deleted > 0;
        } catch (error) {
            this._handleError(error, 'deleteModel');
        }
    }

    async seedEmbedModels() {
        try {
            console.log('🔄 Seeding embedding providers and models...');

            // ---------------------------
            // SEED PROVIDERS
            // ---------------------------
            for (const provider of EMBEDDING_PROVIDER_SEED) {
                const exists = await this.embeddingProvider.findOne({
                    where: { name: provider.name }
                });

                if (!exists) {
                    await this.embeddingProvider.create({
                        ...provider,
                        iconUrl:
                            providersIconUrl[provider.name.toLowerCase()] ?? ''
                    });
                    console.log(`✅ Added provider: ${provider.name}`);
                } else {
                    console.log(`ℹ️ Provider already exists: ${provider.name}`);
                }
            }

            // ---------------------------
            // SEED EMBEDDING MODELS
            // ---------------------------
            for (const model of EMBED_MODELS) {
                // Find the provider first
                const provider = await this.embeddingProvider.findOne({
                    where: { name: model.provider }
                });

                if (!provider) {
                    console.warn(
                        `⚠️ Provider not found for model: ${model.name}, skipping...`
                    );
                    continue;
                }

                // Check if model already exists
                const exists = await this.embeddingllmModel.findOne({
                    where: { name: model.name, providerId: provider.id }
                });

                if (!exists) {
                    await this.embeddingllmModel.create({
                        name: model.name,
                        providerId: provider.id, // <- use providerId!

                        isActive: model.isActive ?? false
                    });
                    console.log(
                        `✅ Added model: ${provider.name} → ${model.name}`
                    );
                } else {
                    console.log(
                        `ℹ️ Model already exists: ${provider.name} → ${model.name}`
                    );
                }
            }

            console.log('✨ Seeding complete.');
        } catch (error) {
            console.log(error);

            this._handleError(error, 'seeding embed models');
        }
    }
}
