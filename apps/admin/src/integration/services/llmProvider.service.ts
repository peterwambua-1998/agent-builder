import { CreationAttributes, Op } from 'sequelize';
import { LlmModel } from '../database-models/llm.provider-models';
import { LlmProvider } from '../database-models/llmproviders';
import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import {
    LLM_PROVIDERS,
    providersIconUrl,
    PROVIDER_MODELS,
    REMOTE_PROVIDERS
} from '../seed/llmProvider.seed';
import { LlmOptional } from '../database-models/llm-optional.model';

@Injectable()
export class LlmProviderService {
    private readonly logger = new Logger(LlmProviderService.name);

    constructor(
        @InjectModel(LlmProvider)
        private readonly llmProviderModel: typeof LlmProvider,
        @InjectModel(LlmModel)
        private readonly llmModel: typeof LlmModel,
        @InjectModel(LlmOptional)
        private readonly llmOptionalfields: typeof LlmOptional
    ) { }

    /**
     * Centralized error handler for logging and throwing InternalServerErrorException
     */
    private handleError(context: string, error: any): never {
        // Use NestJS Logger for structured logging
        // If you want configurable verbosity, inject Logger or use a config service
        // For now, use console.error for simplicity
        // Replace with Logger if needed
        this.logger.error(`${context}: ${error.message}`, error.stack);
        throw new Error(`Failed to ${context}`);
    }

    async createLLMProvider(
        data: CreationAttributes<LlmProvider>
    ): Promise<LlmProvider> {
        try {
            return await this.llmProviderModel.create(data);
        } catch (error) {
            this.handleError('create LLMProvider', error);
        }
    }

    async createLLMModel(
        data: CreationAttributes<LlmModel>
    ): Promise<LlmModel> {
        try {
            return await this.llmModel.create(data);
        } catch (error) {
            this.handleError('create LLMModel', error);
        }
    }

    async createLLMOptionalField(
        data: CreationAttributes<LlmOptional>
    ): Promise<LlmOptional> {
        try {
            return await this.llmOptionalfields.create(data);
        } catch (error) {
            this.handleError('create LLMOptionalField', error);
        }
    }

    async findLLMOptionalFieldByProviderId(
        providerId: string
    ): Promise<LlmOptional | null> {
        try {
            const optional = await this.llmOptionalfields.findOne({
                where: { providerId }
            });
            return optional;
        } catch (error) {
            this.handleError('find LLMOptionalField by providerId', error);
        }
    }

    async findLLMProviderById(
        id: string,
        providerName?: string
    ): Promise<LlmProvider | null> {
        this.logger.log(`Finding LLMProvider by id: ${id}, name: ${providerName}`);
        try {
            const where = providerName
                ? {
                    name: {
                        [Op.iLike]: providerName, // case-insensitive
                    },
                }
                : { id };

            return await this.llmProviderModel.findOne({ where });
        } catch (error) {
            this.handleError('find LLMProvider', error);
            return null;
        }
    }

    async findLLMModelById(id: string): Promise<LlmModel | null> {
        try {
            return await this.llmModel.findByPk(id);
        } catch (error) {
            this.handleError('find LLMModel by id', error);
        }
    }

    async updateLLMProvider(
        id: string,
        data: Partial<CreationAttributes<LlmProvider>>
    ): Promise<string | null> {
        try {
            const llmProvider = await this.findLLMProviderById(id);
            if (!llmProvider) return null;
            if (data.status) {
                data.status = Boolean(data.status);
            }
            await llmProvider.update(data);
            return 'Updated Successfully';
        } catch (error) {
            this.handleError('update LLMProvider', error);
        }
    }

    async updateLLMModel(
        id: string,
        data: Partial<CreationAttributes<LlmModel>>
    ) {
        try {
            const llmModel = await this.findLLMModelById(id);
            if (!llmModel) return null;
            if (data.status) {
                data.status = Boolean(data.status);
            }
            await llmModel.update(data);
            return 'Updated Model Successfully';
        } catch (error) {
            this.handleError('update LLMModel', error);
        }
    }

    //update optional fields
    async updateOptionalFields(
        id: string,
        data: Partial<CreationAttributes<LlmOptional>>
    ) {
        try {
            const llmOptional = await this.llmOptionalfields.findByPk(id);
            if (!llmOptional) return null;
            await llmOptional.update(data);
            return 'Updated Optional Fields Successfully';
        } catch (error) {
            this.handleError('update OptionalFields', error);
        }
    }

    // list models of a provider
    async listLLMModels(
        providerId: string,
        admin: boolean = false
    ): Promise<LlmModel[]> {
        try {
            if (!admin) {
                let data = await this.llmModel.findAll({
                    where: { providerId }
                });
                return data;
            } else {
                let data = await this.llmModel.findAll({
                    where: { providerId },
                    attributes: ['id', 'name', 'providerId']
                });
                return data;
            }
        } catch (error) {
            this.handleError('list LLMModels', error);
        }
    }

    // list required and optional fields of a provider by id
    async listProviderFields(providerId: string) {
        try {
            const providerFields = await this.llmProviderModel.findByPk(
                providerId,
                { attributes: ['required', 'optional', 'adminControl'] }
            );
            if (!providerFields) {
                return { required: [], optional: [] };
            }
            return providerFields;
        } catch (error) {
            this.handleError('list ProviderFields', error);
        }
    }

    // list all provider name and description
    async listLLMProviders(admin: boolean = false): Promise<LlmProvider[]> {
        try {
            if (admin) {
                let data = await this.llmProviderModel.findAll();
                return data;
            } else {
                let data = await this.llmProviderModel.findAll({
                    attributes: ['id', 'name', 'iconUrl']
                });
                return data;
            }
        } catch (error) {
            this.handleError('list LLMProviders', error);
        }
    }

    // delete provider
    async deleteLLMProvider(id: string): Promise<string | null> {
        try {
            const llmProvider = await this.findLLMProviderById(id);
            if (!llmProvider) return null;
            await llmProvider.destroy();
            return 'Deleted Successfully';
        } catch (error) {
            this.handleError('delete LLMProvider', error);
        }
    }

    // delete model
    async deleteLLMModel(id: string): Promise<string | null> {
        try {
            const llmModel = await this.findLLMModelById(id);
            if (!llmModel) return null;
            await llmModel.destroy();
            return 'Deleted Successfully';
        } catch (error) {
            this.handleError('delete LLMModel', error);
        }
    }

    async deleteLLMOptionalField(Id: string): Promise<string | null> {
        try {
            const llmOptional = await this.llmOptionalfields.findByPk(Id);
            if (!llmOptional) return null;
            await llmOptional.destroy();
            return 'Deleted Successfully';
        } catch (error) {
            this.handleError('delete LLMOptionalField', error);
        }
    }


    async seedProviderDb() {
        try {
            console.log('Seeding LLM Providers...');

            // 1. Fetch existing providers to avoid duplicates
            const existingProviders = await this.llmProviderModel.findAll();
            const existingProviderMap = Object.fromEntries(
                existingProviders.map(p => [p.name, p])
            );

            // 2. Loop through LLM_PROVIDERS and insert missing ones
            for (const [name, provider] of Object.entries(LLM_PROVIDERS)) {
                if (existingProviderMap[name]) {
                    // Provider already exists
                    continue;
                }

                // Build type-safe object for insertion
                await this.llmProviderModel.create({
                    name,
                    classRef: provider.classRef,
                    required: provider.required,
                    optional: provider.optional ?? [],
                    argMap: provider.argMap,
                    status: false,
                    adminControl: true,
                    systemInstruction: '',
                    iconUrl: providersIconUrl[name] ?? ''
                } as unknown as CreationAttributes<LlmProvider>);

                console.log(`Added provider: ${name}`);
            }

            console.log('✅ Providers seeding complete.');
        } catch (error) {
            this.handleError('seedProviderDb', error);
        }
    }





    async getModels(provider: string, apiKey: string): Promise<string[]> {
        const normalizeProvider = (provider: string) =>
            provider.toLowerCase().trim();

        // 🔁 If provider does NOT have a remote API → return hard-coded models
        if (!REMOTE_PROVIDERS.has(normalizeProvider(provider))) {
            const models = PROVIDER_MODELS[normalizeProvider(provider)];

            if (!models) {
                throw new HttpException(
                    `Unknown provider: ${provider}`,
                    HttpStatus.BAD_REQUEST
                );
            }

            return models;
        }

        if (!apiKey) {
            throw new HttpException(
                `API key is required for ${provider}`,
                HttpStatus.BAD_REQUEST
            );
        }

        let url = '';
        let headers: Record<string, string> = {};

        switch (provider) {
            case 'cohere':
                url = 'https://api.cohere.ai/v1/models';
                headers = {
                    Authorization: `Bearer ${apiKey}`,
                    'Content-Type': 'application/json'
                };
                break;

            case 'anthropic':
                url = 'https://api.anthropic.com/v1/models';
                headers = {
                    'X-Api-Key': apiKey,
                    'anthropic-version': '2023-06-01',
                    'Content-Type': 'application/json'
                };
                break;

            case 'cerebras':
                url = 'https://api.cerebras.ai/v1/models';
                headers = {
                    Authorization: `Bearer ${apiKey}`,
                    Accept: 'application/json'
                };
                break;

            case 'deepseek':
                url = 'https://api.deepseek.com/models';
                headers = {
                    Authorization: `Bearer ${apiKey}`,
                    'Content-Type': 'application/json'
                };
                break;

            case 'google genai':
                url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;
                headers = {};
                break;

            case 'groq':
                url = 'https://api.groq.com/openai/v1/models';
                headers = {
                    Authorization: `Bearer ${apiKey}`,
                    'Content-Type': 'application/json'
                };
                break;
            case 'mistralai':
                url = 'https://api.mistral.ai/v1/models';
                headers = {
                    Authorization: `Bearer ${apiKey}`,
                    'Content-Type': 'application/json'
                };
                break;
            case 'openai':
                url = 'https://api.openai.com/v1/models';
                headers = {
                    Authorization: `Bearer ${apiKey}`,
                    'Content-Type': 'application/json'
                };
                break;
            case 'premai':
                url = 'https://studio.premai.io/api/v1/models';
                headers = { Authorization: `Bearer ${apiKey}` };
                break;
            case 'huggingface':
                url =
                    'https://huggingface.co/api/models?filter=sentence-transformers';
                headers = {};
                break;

            default:
                throw new HttpException(
                    `${provider} does not have a public list-models API implemented`,
                    HttpStatus.BAD_REQUEST
                );
        }

        try {
            const res = await fetch(url, { headers });
            const data = await res.json();

            let modelList: string[] = [];

            if (provider === 'cohere')
                modelList = data.models.map((m: any) => m.name);
            if (provider === 'anthropic')
                modelList = data.data.map((m: any) => m.id);
            if (provider === 'cerebras')
                modelList = data.data.map((m: any) => m.id);
            if (provider === 'deepseek')
                modelList = data.data?.map((m: any) => m.id) || [];
            if (provider === 'google genai')
                modelList = data.models.map((m: any) =>
                    m.name.replace('models/', '')
                );
            if (provider === 'groq')
                modelList = data.data.map((m: any) => m.id); // Groq uses `id`
            if (provider === 'mistralai')
                modelList = data.data.map((m: any) => m.id);
            if (provider === 'openai')
                modelList = data.data.map((m: any) => m.id);
            if (provider === 'premai')
                modelList = data.data.map((m: any) => m.id);
            if (provider === 'huggingface')
                modelList = data.map((m: any) => m.id);

            return modelList;
        } catch (err) {
            console.log(`Failed to fetch models for ${provider}: ${err}`);
            throw new HttpException(
                `Failed to fetch models for ${provider}: ${err}`,
                HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }
}
