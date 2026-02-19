import { Inject, Injectable } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { load } from '@langchain/core/load';
import { BaseChatModel } from '@langchain/core/language_models/chat_models';
import { ProviderClassMap } from './langchainProvider';
import { OpenAIEmbeddings } from '@langchain/openai';
import { HuggingFaceInferenceEmbeddings } from '@langchain/community/embeddings/hf';
import { OllamaEmbeddings } from '@langchain/ollama';
import { CohereEmbeddings } from '@langchain/cohere';
import { GoogleGenerativeAIEmbeddings } from '@langchain/google-genai';
import { MistralAIEmbeddings } from '@langchain/mistralai';

@Injectable()
export class IntergrationService {
    constructor(
        @Inject('INTEGRATIONS_SERVICE')
        private readonly integrationsService: ClientProxy
    ) { }

    async getMyModel(
        userId: string,
        modelName?: string,
        temperature: number = 0.1
    ) {
        try {
            console.log(`Getting model for user ${userId}, model: ${modelName} for chat`);

            const modelData = await firstValueFrom(
                this.integrationsService.send('get.user.llm', {
                    userId,
                    modelType: 'chatting',
                    // modelName
                })
            );

            type UserModelData = {
                args?: Record<string, any>;
                config?: {
                    classRef?: string;
                    argMap?: Record<string, string>;
                    [key: string]: any;
                };
                [key: string]: any;
            };

            const { args = {}, config = {} } = modelData as UserModelData;

            if (!config?.classRef) {
                throw new Error('No provider class reference found');
            }

            const ProviderClass = ProviderClassMap[config.classRef];

            if (!ProviderClass) {
                throw new Error(`Unsupported provider class: ${config.classRef}`);
            }

            // Build constructor args using argMap
            const constructorArgs: Record<string, any> = {};

            const argMap = config.argMap ?? {};

            for (const [sourceKey, targetKey] of Object.entries(argMap)) {
                if (args[sourceKey] !== undefined && args[sourceKey] !== null) {
                    constructorArgs[sourceKey] = args[sourceKey];
                    console.log({ sourceKey, targetKey })
                }
            }

            // Optional override
            if (temperature !== undefined && 'temperature' in constructorArgs) {
                constructorArgs.temperature = temperature;
            }

            console.log(
                `Instantiating ${config.classRef} with args:`,
                constructorArgs
            );


            const model = new ProviderClass(constructorArgs);

            console.log(`Model instantiated:`, model);
            return model;
        } catch (error: any) {
            throw new Error(`Failed to get my model: ${error.message}`);
        }
    }

    async getMyEmbeddingModel(userId: string, modelName?: string) {
        try {
            console.log(`Getting embedding model for user ${userId}, model: ${modelName}`);

            const modelData = await firstValueFrom(
                this.integrationsService.send('llm.user.all.models', { userId })
            );

            const userProviders = modelData.userProvider || [];

            let selectedProvider: any;

            if (modelName) {
                selectedProvider = userProviders.find((p: any) => p.model === modelName);
            }

            // Fallback 1: Look for a model that explicitly contains "embedding" in its name
            if (!selectedProvider) {
                selectedProvider = userProviders.find((p: any) =>
                    p.model && p.model.toLowerCase().includes('embedding')
                );
            }

            // Fallback 2: Prefer OpenAI if available, as it's the most common default
            if (!selectedProvider) {
                selectedProvider = userProviders.find((p: any) => p.provider.toLowerCase().includes('openai'));
            }

            if (!selectedProvider && userProviders.length > 0) {
                selectedProvider = userProviders[0];
            }

            if (!selectedProvider) {
                throw new Error('No LLM providers configured for this user for embeddings');
            }

            const providerKey = selectedProvider.provider.toLowerCase();
            const model = selectedProvider.model;
            const apiKey = selectedProvider.apiKey;

            if (providerKey.includes('openai')) {
                return new OpenAIEmbeddings({
                    apiKey,
                    model: model || 'text-embedding-3-large'
                });
            } else if (providerKey.includes('huggingface')) {
                return new HuggingFaceInferenceEmbeddings({
                    apiKey,
                    provider: 'hf-inference',
                    model: model
                });
            } else if (providerKey.includes('ollama')) {
                return new OllamaEmbeddings({
                    model: model,
                    baseUrl: 'http://localhost:11434'
                });
            } else if (providerKey.includes('cohere')) {
                return new CohereEmbeddings({
                    apiKey,
                    model: model
                });
            } else if (providerKey.includes('google')) {
                return new GoogleGenerativeAIEmbeddings({
                    apiKey,
                    model: model
                });
            } else if (providerKey.includes('mistral')) {
                return new MistralAIEmbeddings({
                    apiKey,
                    model: model
                });
            } else {
                // Final fallback to OpenAI with provided key if possible
                console.warn(`Provider ${providerKey} not explicitly mapped for embeddings, falling back to OpenAI format.`);
                return new OpenAIEmbeddings({
                    apiKey: process.env.OPENAI_API_KEY,
                    model: model || 'text-embedding-3-large'
                });
            }

        } catch (error) {
            throw new Error(`Failed to get embedding model: ${error.message}`);
        }
    }

    async test() {
        const model = await this.getMyModel(
            '05224-3910-8331-a0a1-a7afda8a7282'
        );

        const res = await model.invoke('What is your name?');
        return res;
    }
}
