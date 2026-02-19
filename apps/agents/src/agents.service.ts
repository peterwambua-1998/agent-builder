import { Injectable, NotFoundException, Inject } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Agent } from './models/agent.model';
import { AgentConfig } from './models/agent-config.model';
import { Variable } from './models/variable.model';
import {
    CreateAgentDto,
    UpdateAgentDto,
    AgentResponseDto
} from './dto/agents.dto';
import { Sequelize } from 'sequelize-typescript';
import { Settings } from './models/settings.model';
import { ChatOpenAI } from '@langchain/openai';
import { ChatAnthropic } from '@langchain/anthropic';
import { ChatPromptTemplate } from '@langchain/core/prompts';
import { HuggingFaceInference } from '@langchain/community/llms/hf';
import { ChatTogetherAI } from '@langchain/community/chat_models/togetherai';
import { HttpService } from '@nestjs/axios';
import { catchError, firstValueFrom } from 'rxjs';
import { ConfigService } from '@nestjs/config';
import { AxiosError } from 'axios';
import { SmsConfig } from './models/sms-config.model';
import { WebTriggerService } from './web-trigger/web-trigger.service';
import { ClientProxy } from '@nestjs/microservices';
// Import all supported providers
import { ChatAlibabaTongyi } from '@langchain/community/chat_models/alibaba_tongyi';
import { AzureChatOpenAI } from '@langchain/openai';
import { ChatBaiduQianfan } from '@langchain/baidu-qianfan';
import { BedrockChat } from '@langchain/community/chat_models/bedrock';
import { ChatBedrockConverse } from '@langchain/aws';
import { ChatCerebras } from '@langchain/cerebras';
import { ChatCloudflareWorkersAI } from '@langchain/cloudflare';
import { ChatCohere } from '@langchain/cohere';
import { ChatDeepInfra } from '@langchain/community/chat_models/deepinfra';
import { ChatDeepSeek } from '@langchain/deepseek';
import { ChatFriendli } from '@langchain/community/chat_models/friendli';
import { ChatGoogleGenerativeAI } from '@langchain/google-genai';
import { ChatGroq } from '@langchain/groq';
import { ChatWatsonx } from '@langchain/community/chat_models/ibm';
import { ChatMinimax } from '@langchain/community/chat_models/minimax';
import { ChatMistralAI } from '@langchain/mistralai';
import { ChatMoonshot } from '@langchain/community/chat_models/moonshot';
import { ChatPerplexity } from '@langchain/community/chat_models/perplexity';
import { ChatPrem } from '@langchain/community/chat_models/premai';
import { ChatTencentHunyuan } from '@langchain/community/chat_models/tencent_hunyuan';
import { ChatXAI } from '@langchain/xai';
import { ChatYandexGPT } from '@langchain/yandex/chat_models';
import { ChatZhipuAI } from '@langchain/community/chat_models/zhipuai';

// Mapping of provider class names to classes
const ProviderClassMap: Record<string, any> = {
    ChatAlibabaTongyi,
    ChatAnthropic,
    AzureChatOpenAI,
    ChatBaiduQianfan,
    BedrockChat,
    ChatBedrockConverse,
    ChatCerebras,
    ChatCloudflareWorkersAI,
    ChatCohere,
    ChatDeepSeek,
    ChatFriendli,
    ChatGoogleGenerativeAI,
    ChatGroq,
    ChatWatsonx,
    ChatMinimax,
    ChatMistralAI,
    ChatMoonshot,
    ChatOpenAI,
    ChatPerplexity,
    ChatPrem,
    ChatTencentHunyuan,
    ChatTogetherAI,
    ChatXAI,
    ChatYandexGPT,
    ChatZhipuAI
};

@Injectable()
export class AgentsService {
    constructor(
        @InjectModel(Agent)
        private agentsModel: typeof Agent,
        @InjectModel(AgentConfig)
        private agentConfigModel: typeof AgentConfig,
        @InjectModel(Variable)
        private variableModel: typeof Variable,
        private sequelize: Sequelize,
        @InjectModel(Settings)
        private settings: typeof Settings,
        private readonly httpService: HttpService,
        private configService: ConfigService,
        @InjectModel(SmsConfig) private smsConfigModel: typeof SmsConfig,
        private readonly webTriggerService: WebTriggerService,
        @Inject('INTEGRATIONS_SERVICE')
        private readonly integrationsService: ClientProxy
    ) {}

    async triggerCheckout(
        agentId: string,
        projectId: string,
        sessionId: string
    ): Promise<{ success: boolean }> {
        try {
            return { success: true };
        } catch (error) {
            console.error(
                'Failed to trigger checkout from AgentsService:',
                error
            );
            return { success: false };
        }
    }

    async findAll(
        userId: string,
        projectId: string
    ): Promise<AgentResponseDto[]> {
        const agents = await this.agentsModel.findAll({
            where: { userId, projectId },
            order: [['createdAt', 'DESC']]
        });
        return agents.map((agent) => this.toResponseDto(agent));
    }

    async findOne(id: string): Promise<AgentResponseDto> {
        const agent = await this.agentsModel.findByPk(id);
        if (!agent) {
            throw new NotFoundException(`Agent with ID ${id} not found`);
        }
        return this.toResponseDto(agent);
    }

    async create(createAgentDto: any): Promise<AgentResponseDto> {
        const transaction = await this.sequelize.transaction();

        const ADMIN_URL =
            this.configService.get('ADMIN_SERVER_URL') ||
            'http://localhost:8080';

        try {
            // Create the agent
            const agent = await this.agentsModel.create(
                {
                    ...createAgentDto,
                    live: false // Default to false
                },
                { transaction }
            );

            console.log(ADMIN_URL + '/api/system-variables');

            let { data } = await firstValueFrom(
                this.httpService.get(ADMIN_URL + '/api/system-variables').pipe(
                    catchError((error: AxiosError) => {
                        console.error(error);
                        throw new Error('An error happened!');
                    })
                )
            );

            console.log('===data===');
            console.log(data);

            const defaultVariables = data.map((variable: any) => ({
                agentId: agent.id,
                adminVariableId: variable.id,
                name: variable.name,
                description: variable.description,
                type: 'system',
                database: variable.database,
                table: variable.table,
                column: variable.column
            }));

            console.log('default variables');
            console.log(defaultVariables);

            await this.variableModel.bulkCreate(defaultVariables as any, {
                transaction
            });

            // Create agent config with default values
            await this.agentConfigModel.create(
                {
                    agentId: agent.id,
                    chatIcon: null,
                    botAvatar: null,
                    primaryColor: '#a855f7',
                    secondaryColor: '#dea9f0',
                    interfaceWidth: '380',
                    headerTitle: 'ChatBot Assistant',
                    messageDelaySeconds: 0.0,
                    displayType: 'floating'
                },
                { transaction }
            );

            await transaction.commit();
            return this.toResponseDto(agent);
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    async update(id: string, updateAgentDto: any): Promise<AgentResponseDto> {
        const [updateCount, agents] = await this.agentsModel.update(
            { ...updateAgentDto },
            {
                where: { id },
                returning: true
            }
        );

        if (updateCount === 0) {
            throw new NotFoundException(`Agent with ID ${id} not found`);
        }

        return this.toResponseDto(agents[0]);
    }

    async remove(id: string): Promise<any> {
        const deleted = await this.agentsModel.destroy({
            where: { id }
        });

        if (deleted === 0) {
            throw new NotFoundException(`Agent with ID ${id} not found`);
        }
        return { deleted: true };
    }

    async getConfig(id: string): Promise<any> {
        const config = await this.agentsModel.findByPk(id);
        return config;
    }

    async updateMessageDelay(
        agentId: string,
        messageDelaySeconds: number
    ): Promise<{ success: boolean; messageDelaySeconds: number }> {
        const [updateCount] = await this.agentConfigModel.update(
            { messageDelaySeconds },
            {
                where: { agentId }
            }
        );

        if (updateCount === 0) {
            throw new NotFoundException(
                `Agent config for agent ${agentId} not found`
            );
        }

        return { success: true, messageDelaySeconds };
    }

    async saveAudioFlow(file: Express.Multer.File): Promise<{ path: string }> {
        if (!file) {
            throw new Error('No audio file provided');
        }

        // Return the file path relative to the uploads directory
        const relativePath = `/uploads/audio/${file.filename}`;
        return { path: relativePath };
    }

    async saveImageFlow(file: Express.Multer.File): Promise<{ path: string }> {
        if (!file) {
            throw new Error('No image file provided');
        }

        // Return the file path relative to the uploads directory
        const relativePath = `/uploads/images/${file.filename}`;
        return { path: relativePath };
    }

    async saveVideoFlow(file: Express.Multer.File): Promise<{ path: string }> {
        if (!file) {
            throw new Error('No video file provided');
        }

        // Return the file path relative to the uploads directory
        const relativePath = `/uploads/videos/${file.filename}`;
        return { path: relativePath };
    }

    async getSettings(agentId: string): Promise<any> {
        const settings = await this.settings.findOne({ where: { agentId } });
        if (!settings) {
            return {
                temperature: '0.0',
                delay: '0.0'
            };
        }
        return settings;
    }

    async updateSettings(agentId: string, updateDto: any) {
        try {
            let setting = await this.settings.findOne({ where: { agentId } });
            if (!setting) {
                // save settings
                setting = await this.settings.create({ agentId, ...updateDto });
                return setting;
            }
            await this.settings.update(updateDto, { where: { agentId } });
            return this.getSettings(agentId);
        } catch (error) {
            throw error;
        }
    }

    private toResponseDto(agent: Agent): any {
        return {
            id: agent.id,
            projectId: agent.projectId,
            userId: agent.userId,
            name: agent.name,
            live: agent.live,
            createdAt: agent.createdAt,
            updatedAt: agent.updatedAt
        };
    }

    async askModel(data: any): Promise<any> {
        // Implement the logic to process the model request
        console.log('Processing model request:', data);

        try {
            // Fetch the agent to get the userId
            // Assuming data contains agentId or projectId to find the user
            // If not, we might need userId passed in data.
            // Based on context, data has projectId.
            // Let's find an agent for this project to determine the user, or rely on data.userId if available (not in current params)
            // But we need userId to fetch user models.
            // Let's assume we can get userId from the agent associated with the project
            // Or data passed from frontend contains more info?
            // "data" passed to askModel comes from frontend useWorkflowEngine -> api.askModel
            // api.askModel sends { prompt, model, temperature, projectId, instructions, selectedModel }
            
            // We need userId to fetch user's models.
            // Let's fetch one agent from the project to find the owner/userId
            const agent = await this.agentsModel.findOne({ where: { projectId: data.projectId } });
            if (!agent) {
                 throw new NotFoundException('Agent/Project not found to determine user');
            }
            const userId = agent.userId;

            const modelData = await firstValueFrom(
                this.integrationsService.send('llm.user.all.models', { userId })
            );

            const userProviders = modelData.userProvider || [];
            let selectedProvider: any;

            // Prioritize specific model selection
            const modelToFind = data.selectedModel || data.model;

            if (modelToFind) {
                selectedProvider = userProviders.find((p: any) => p.model === modelToFind);
            }

            // Fallback
            if (!selectedProvider && userProviders.length > 0) {
                 selectedProvider = userProviders[0];
            }

            if (!selectedProvider) {
                 throw new NotFoundException('No configured LLM provider found for this user');
            }

            console.log('Selected Provider:', selectedProvider);

            // Determine class name
            let className = '';
            const providerKey = selectedProvider.provider.toLowerCase();

            if (providerKey.includes('openai')) className = 'ChatOpenAI';
            else if (providerKey.includes('anthropic')) className = 'ChatAnthropic';
            else if (providerKey.includes('google')) className = 'ChatGoogleGenerativeAI';
            else if (providerKey.includes('mistral')) className = 'ChatMistralAI';
            else if (providerKey.includes('cohere')) className = 'ChatCohere';
            
            // Fallback map check
            if (!className) {
                const keys = Object.keys(ProviderClassMap);
                const match = keys.find(k => k.toLowerCase().includes(providerKey));
                if (match) className = match;
            }

            if (!className || !ProviderClassMap[className]) {
                 // Final check
                 if (providerKey === 'azure_openai') className = 'AzureChatOpenAI';
                 else throw new Error(`Unsupported provider type: ${selectedProvider.provider}`);
            }

            const ProviderClass = ProviderClassMap[className];

            // Construct args
            const args: any = {
                modelName: selectedProvider.model,
                temperature: data.temperature || 0.7,
            };

            // Map API key
            if (className === 'ChatOpenAI') {
                args.openAIApiKey = selectedProvider.apiKey;
            } else if (className === 'ChatAnthropic') {
                args.anthropicApiKey = selectedProvider.apiKey;
            } else if (className === 'ChatGoogleGenerativeAI') {
                args.apiKey = selectedProvider.apiKey;
            } else {
                args.apiKey = selectedProvider.apiKey;
            }

            const model = new ProviderClass(args);

            console.log('Using model class:', className);

            const promptTemplate = ChatPromptTemplate.fromMessages([
                ['system', '{instructions}'],
                ['human', '{question}']
            ]);

            const formattedPrompt = await promptTemplate.formatMessages({
                instructions:
                    data.instructions || 'You are an expert AI assistant.',
                question: data.prompt
            });

            // Send to model
            const response = await model.invoke(formattedPrompt);

            console.log('model response', response);

            // Handle different response formats (content vs text)
            const answer = response.content || response.text || JSON.stringify(response);

            return {
                answer: answer
            };
        } catch (error) {
            console.error('Error processing model request:', error);
            throw new NotFoundException(`Error processing model request: ${error.message}`);
        }
    }

    async syncVariables(variable: any) {
        console.log('variable', variable);

        try {
            variable = variable.data;

            let agents = await this.agentsModel.findAll();

            console.log('agents', agents.length);

            for (let agent of agents) {
                // check if variable exists
                let existingVar = await this.variableModel.findOne({
                    where: { adminVariableId: variable.id, agentId: agent.id }
                });
                if (existingVar) {
                    // update variable
                    await this.variableModel.update(
                        {
                            name: variable.name,
                            adminVariableId: variable.id,
                            description: variable.description,
                            database: variable.database,
                            table: variable.table,
                            column: variable.column
                        },
                        { where: { id: existingVar.id } }
                    );
                } else {
                    await this.variableModel.create({
                        agentId: agent.id,
                        adminVariableId: variable.id,
                        name: variable.name,
                        description: variable.description,
                        type: 'system',
                        database: variable.database,
                        table: variable.table,
                        column: variable.column
                    });
                }
            }
            return { success: true };
        } catch (error) {
            throw error;
        }
    }

    async createShortLink(url: string): Promise<{ shortUrl: string }> {
        try {
            const response = await firstValueFrom(
                this.httpService.get(
                    `http://tinyurl.com/api-create.php?url=${encodeURIComponent(url)}`
                )
            );
            return { shortUrl: response.data };
        } catch (error) {
            console.error('Failed to create short link', error);
            // Fallback to original URL
            return { shortUrl: url };
        }
    }
}
