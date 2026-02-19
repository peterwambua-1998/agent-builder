import { MessagePattern, Payload } from '@nestjs/microservices';
import { Controller, BadRequestException } from '@nestjs/common';
import { LLMService } from './llm.service';
import { handleRequest } from '../utils/handle-request';
import { HumanMessage } from '@langchain/core/messages';
import { ChatMoonshot } from '@langchain/community/chat_models/moonshot';

@Controller('llm')
export class LLMController {
    constructor(private readonly llmService: LLMService) { }

    @MessagePattern('llm.providers')
    listProviders() {
        return handleRequest(
            async () => this.llmService.listProviders(),
            'Failed to list providers'
        );
    }

    @MessagePattern('llmProvider.fields')
    getProviderFields(@Payload() payload: { providerId: string }) {
        return handleRequest(async () => {
            const { providerId } = payload;
            if (!providerId) {
                throw new BadRequestException('Provider ID is required');
            }
            return this.llmService.getProviderFields(providerId);
        }, 'Failed to get provider fields');
    }

    @MessagePattern('llm.data.create')
    createLLMData(@Payload() llmData: any) {
        const { models, ...rest } = llmData;
        if (!models) {
            throw new Error('Pass models as a list eg models: [m1, m2]');
        }

        const preparedModels = models.map((model) => ({
            ...rest, // userId, providerId, provider, etc.
            model
        }));

        return this.llmService.createMany(preparedModels);
    }

    @MessagePattern('llm.data.update')
    updateLLMData(@Payload() llmData: any) {
        return handleRequest(() => {
            const { userId, ...restData } = llmData;
            if (!userId) {
                throw new BadRequestException('User ID is required');
            }
            return this.llmService.updateLLMModelData(userId, restData);
        }, 'Failed to update LLM data');
    }

    @MessagePattern('llm.data.delete')
    async deleteLLMData(@Payload() payload: { userId: string; modelId: string }) {
        return handleRequest(async () => {
            const { userId, modelId } = payload;

            if (!userId || !modelId) {
                throw new BadRequestException('userId and modelId are required');
            }

            return this.llmService.deleteLLMModelData(userId, modelId);
        }, 'Failed to delete LLM data');
    }


    @MessagePattern('llm.user.all.models')
    getUserModels(@Payload() data: { userId: string; workflow?: boolean }) {
        const { userId, workflow } = data;
        return this.llmService.getAllUserModel(userId, workflow);
    }

    @MessagePattern('get.user.llm')
    getUserLLMData(@Payload() payload: { userId: string, modelType?: 'chatting' | 'embedding', modelName?: string }) {
        console.log(payload);

        return handleRequest(async () => {
            if (!payload.userId) {
                throw new BadRequestException('User ID is required');
            }
            console.log('getting user model ...........');
            const model = await this.llmService.getLLMModelsByUserId(
                payload.userId
                , payload.modelType,
                payload.modelName
            );
            // const language = await this.llmService.getDefaultLanguage(userId)

            if (!model) {
                throw new BadRequestException(
                    'No LLM model found for this user'
                );
            }

            /*
        let language = 'english'
        console.log('language', language, 'systemInstruction', systemInstruction);
        //const messages = [new HumanMessage("What is your name, i am bonny")];

        return await model.invoke([
          ["system", `Always use the ${language} language. ${systemInstruction}`],
          ["human", "What is your name, I am Bonny"],
        ]);*/
            return model;
        }, 'Failed to get user LLM data');
    }

    @MessagePattern('get.llmModel.byUserId')
    async handleGetLLMModelByUserId(@Payload() data: { userId: string }) {
        const { userId } = data;

        const results = await this.llmService.getLLMModelsByUserId(userId);

        return results;
    }

    @MessagePattern('list.models.byProviderId')
    async getListOfModelsByProvider(
        @Payload() payload: { providerId: string }
    ) {
        console.log('Fetching models for provider:', payload.providerId);
        return handleRequest(async () => {
            const { providerId } = payload;
            if (!providerId) {
                throw new BadRequestException('Provider ID is required');
            }
            const results =
                await this.llmService.listLLMModelsbyProviderId(providerId);
            return results;
        }, 'Failed to get list of models by provider');
    }
}
