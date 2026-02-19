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
import { ChatMinimax } from "@langchain/community/chat_models/minimax";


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
                    modelName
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
                this.integrationsService.send('get.user.llm', {
                    userId,
                    modelType: 'embedding'
                })
            );




            if (!modelData) {
                throw new Error('No embedding model configured for user');
            }

            const { provider, model, apiKey } = modelData;
            console.log(`Embedding model data: Provider=${provider}, Model=${model}`);

            const providerKey = provider.toLowerCase();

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
                    model: model,
                });
            } else {
                console.warn(`Provider ${providerKey} not explicitly mapped for embeddings, falling back to OpenAI format.`);
                return new OpenAIEmbeddings({
                    apiKey,
                    model: model || 'text-embedding-3-large'
                });
            }

        } catch (error) {
            throw new Error(`Failed to get embedding model: ${error.message}`);
        }
    }

    async test() {
        const model = await this.getMyModel(
            '48dc6fcf-3615-4c47-be9e-1f3d1a011aee', 'llama-3.1-8b-instant1',
        );

        const res = await model.invoke('What is your name?');
        return res;
    }
}
