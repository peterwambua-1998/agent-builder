import { Inject, Injectable } from '@nestjs/common';
import { LLMModelData } from './llm.models';
import { ProviderClassMap, ProviderConfig } from './llm.provider';
import { InjectModel } from '@nestjs/sequelize';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import axios from 'axios';

@Injectable()
export class LLMService {
    constructor(
        @InjectModel(LLMModelData)
        private readonly llmModel: typeof LLMModelData,
        @Inject('ADMIN_SERVICE') private readonly adminClient: ClientProxy,
        @Inject('KNOWLEDGE_BASE_SERVICE')
        private readonly knowledgeBaseService: ClientProxy
    ) { }

    async createOrUpdateLLMModelData(
        data: Partial<LLMModelData>
    ): Promise<string> {
        const userId = data.userId;
        if (!userId) {
            throw new Error(
                'User ID is required to create or update LLM model data'
            );
        }

        const created = await this.llmModel.create(data);

        return 'Created the data';
    }

    async createMany(models: Array<Partial<LLMModelData>>) {
        if (!models.length) return [];

        const { userId, provider, modelType } = models[0];

        // 1️⃣ Fetch existing models for this user + provider
        const existingModels = await this.llmModel.findAll({
            where: {
                userId,
                provider,
                model: models.map((m) => m.model)
            },
            attributes: ['model']
        });

        const existingModelSet = new Set(existingModels.map((m) => m.model));


        // 2️⃣ Filter out duplicates
        const newModels = models.filter(
            (m) => m.model && !existingModelSet.has(m.model)
        );


        if (!newModels.length) {
            // Nothing new to insert
            return [];
        }

        // 3️⃣ Insert only new models
        const createdModels = await this.llmModel.bulkCreate(newModels);
        if (modelType === 'embedding') {
            this.knowledgeBaseService.emit(
                'knowledgeBase.delete.all.myEmbeddings',
                { userId }
            );

        }
        return createdModels;
    }


    async getLLMModelData(userId: string): Promise<LLMModelData | null> {
        return this.llmModel.findOne({ where: { userId } });
    }

    async getAdminAiProvider(userId: string): Promise<{
        id: string;
        provider: string;
        authenticator: string;
        max_tokens: number;
        model_ids: string[];
        apiKey: string | null;
    } | null> {
        const url = `${process.env.ADMIN_API_BASE_URL}/subscription/system-features/by-user/${userId}`;

        const response = await axios.get(url);
        const features = response.data?.data ?? [];

        // Find ai_providers feature
        const aiProvidersFeature = features.find(
            (f: any) => f.feature_key === 'ai_providers'
        );

        if (!aiProvidersFeature) return null;

        let currentLimit: any;
        try {
            currentLimit = JSON.parse(aiProvidersFeature.currentLimit);
        } catch {
            return null;
        }

        const providers = currentLimit?.providers ?? [];

        // Find provider with authenticator = admin
        const adminProvider = providers.find(
            (p: any) => p.authenticator === 'admin'
        );

        if (!adminProvider) return null;

        // Make uniform: all model_ids use same apiKey
        const uniformModelIds = (adminProvider.model_ids ?? []).map(
            (model: string) => ({
                model,
                apiKey: adminProvider.api_key ?? null
            })
        );

        return {
            id: adminProvider.id,
            provider: adminProvider.name,
            authenticator: adminProvider.authenticator,
            max_tokens: adminProvider.max_tokens,
            model_ids: uniformModelIds.map((m) => m.model),
            apiKey: adminProvider.api_key ?? null // keep top-level for compatibility
        };
    }

    async getAllUserModel(userId: string, workflow?: boolean) {
        // Fetch user models
        const userModels = await this.llmModel.findAll({
            where: { userId },
            attributes: [
                'id',
                'userId',
                'providerId',
                'provider',
                'model',
                'apiKey',
                'modelType'
            ]
        });

        if (!workflow) {
            return {
                adminProvider: null,
                userProvider: userModels
            };
        }

        // Workflow enabled → fetch admin provider
        const adminProvider = await this.getAdminAiProvider(userId);

        // Make adminProvider models uniform (each model gets same apiKey)
        const uniformAdminModels = (adminProvider?.model_ids ?? []).map(
            (model) => ({
                id: adminProvider?.id ?? '',
                provider: adminProvider?.provider ?? '',
                authenticator: adminProvider?.authenticator ?? '',
                max_tokens: adminProvider?.max_tokens ?? 0,
                model,
                apiKey: adminProvider?.apiKey ?? null
            })
        );

        return {
            adminProvider:
                uniformAdminModels.length > 0 ? uniformAdminModels : null,
            userProvider: userModels
        };
    }

    async getLLMModelsByUserId(
        userId: string, modelType?: 'chatting' | 'embedding', modelName?: string): Promise<any> {
        const where: any = { userId };
        console.log({ modelType });
        if (modelType) {
            where.modelType = modelType;
        }
        if (modelName) {
            where.model = modelName
        }

        const llmData = await this.llmModel.findOne({ where });
        if (!llmData) {
            throw new Error(`No LLM model data found for userId: ${userId}`);
        }
        if (modelType === 'embedding') {
            return llmData;
        }
        const { providerId, provider } = llmData;
        console.log({ provider, providerId })
        const config = await this.getllmProviderBYId(providerId, provider);

        if (!config) throw new Error(`Unsupported provider: ${providerId}`);
        const llmFieldsNames = [
            ...(config.required ?? []),
            ...(config.optional ?? [])
        ];
        const data = {};
        for (const field of llmFieldsNames) {
            data[field] = llmData[field];
        }

        return this.getLLMByProvider(config, data);
    }

    // returns an instance of the LLM based on the provider and data
    async getLLMByProvider(
        config: ProviderConfig,
        data: Record<string, LLMModelData>
    ): Promise<any> {
        for (const field of config.required) {
            if (data[field] === undefined) {
                throw new Error(
                    `Missing required field "${field}" for provider "${config.classRef}"`
                );
            }
        }

        const args: Record<string, any> = {};
        for (const [constructorKey, dataKey] of Object.entries(config.argMap)) {
            if (constructorKey === 'credentials') {
                args[constructorKey] = {
                    accessKeyId: data.accessKey,
                    secretAccessKey: data.secretKey
                };
            } else {
                args[constructorKey] = data[dataKey];
            }
        }

        const ProviderClass = ProviderClassMap[config.classRef];
        if (!ProviderClass)
            throw new Error(
                `No class registered for provider: ${config.classRef}`
            );
        return { args, config };
    }

    async listProviders(): Promise<string[]> {
        return await firstValueFrom(
            this.adminClient.send<string[]>('llm_provider.list', {})
        );
    }

    async getProviderFields(providerId: string) {
        if (!providerId) {
            throw new Error('ProviderId is required to get LLM fields');
        }

        return await firstValueFrom(
            this.adminClient.send('llm_provider.list_fields', providerId)
        );
    }

    async listLLMModelsbyProviderId(providerId: string) {
        if (!providerId) {
            throw new Error('ProviderId is required to list LLM models');
        }

        return await firstValueFrom(
            this.adminClient.send('llm_model.list_by_provider', { providerId })
        );
    }

    async getllmProviderBYId(
        providerId: string,
        provider?: string
    ) {
        if (!providerId) {
            throw new Error('ProviderId is required to get LLM provider');
        }

        console.log({ providerId });
        return await firstValueFrom(
            this.adminClient.send('llm_provider.find_by_id', {
                id: providerId,
                providerName: provider,
            })
        );

    }

    async updateLLMModelData(userId: string, data: Partial<LLMModelData>) {
        return this.llmModel.update(data, { where: { userId } });
    }

    async deleteLLMModelData(
        userId: string,
        modelId: string,
    ): Promise<number> {
        if (!userId || !modelId) {
            throw new Error('userId and modelId are required');
        }

        return this.llmModel.destroy({
            where: {
                userId,
                id: modelId, // MUST match DB column name
            },
        });
    }


    async getDefaultLanguage(userId: string) {
        const generalSetting = await firstValueFrom(
            this.adminClient.send('generalsettings.findActive', { userId })
        );
        if (!generalSetting.success) {
            throw new Error(
                `General settings for user ${userId} not found, ${generalSetting.error}`
            );
        }
        console.log('generalSetting', generalSetting);
        return generalSetting.data.defaultLanguage;
    }
}
