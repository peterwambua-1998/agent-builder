import {
    Injectable,
    NotFoundException,
    InternalServerErrorException,
    Inject
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { CardNode } from '../models/card-node.model';
import { ChildNode } from '../models/child-node.model';
import { Edge } from '../models/edge.model';
import { AINodeConfig } from '../models/aiNode-config.model';
import { Flow } from '../models/flow.model';
import { AgentConfig } from '../models/agent-config.model';
import { EnhanceTextChild } from './enhance-text-child';

// DTOs interfaces, these should be moved to separate files in a real app
interface SaveFlowDto {
    nodesToSave: any[];
    agentId: string;
    edgesToSave: any[];
}

interface SaveAIConfigDto {
    nodeId: string;
    index: number;
    dataSourceId: string;
}

interface SaveCurrentNodeAndIndexDto {
    agentId: string;
    convoId: string;
    currentCard: string;
    childIndex: number;
}

interface DeleteCurrentNodeIndexDto {
    agentId: string;
    convoId: string;
}

interface EnhanceBotTextDto {
    userText: string;
    selectedModel?: string;
    userId: string;
}

interface SaveBotMessageDelayDto {
    agentId: string;
    msgDelaySeconds: number;
}

@Injectable()
export class FlowBuilderService {
    constructor(
        @InjectModel(CardNode) private cardNodeModel: typeof CardNode,
        @InjectModel(ChildNode) private childNodeModel: typeof ChildNode,
        @InjectModel(Edge) private edgeModel: typeof Edge,
        @InjectModel(AINodeConfig)
        private aiNodeConfigModel: typeof AINodeConfig,
        @InjectModel(Flow) private botFlowModel: typeof Flow,
        @InjectModel(AgentConfig) private botConfigModel: typeof AgentConfig,
        @Inject(EnhanceTextChild)
        private EnhanceTextChild: EnhanceTextChild
    ) {}

    async saveFlow(saveFlowDto: SaveFlowDto): Promise<{ success: boolean }> {
        const { nodesToSave, agentId, edgesToSave } = saveFlowDto;

        try {
            const prevNodes = await this.cardNodeModel.findAll({
                where: { agentId: agentId }
            });
            for (const node of prevNodes) {
                await this.childNodeModel.destroy({
                    where: { cardNodeId: node.id }
                });
                await node.destroy();
            }

            await this.edgeModel.destroy({ where: { agentId } });

            for (const node of nodesToSave) {
                const n = await this.cardNodeModel.create({
                    agentId: agentId,
                    nodeId: node.id,
                    title: node.data.title,
                    type: node.type,
                    xPosition: node.position.x,
                    yPosition: node.position.y
                });

                if (node.type !== 'startNode') {
                    for (const child of node.data.children) {
                        await this.childNodeModel.create({
                            cardNodeId: n.id,
                            type: child.type,
                            value:
                                child.type === 'text' || child.type === 'AINode'
                                    ? child.value
                                    : null,
                            label:
                                child.type === 'conversationBtn'
                                    ? child.label
                                    : null,
                            url:
                                child.type === 'image' ||
                                child.type === 'video' ||
                                child.type === 'audio'
                                    ? child.url
                                    : null,
                            link: child.type === 'linkBtn' ? child.link : null,
                            variable: [
                                'input',
                                'typingInput',
                                'AINode',
                                'email',
                                'number',
                                'phone',
                                'date',
                                'dateTime',
                                'dateTimeRange',
                                'file'
                            ].includes(child.type)
                                ? child.variable
                                : null,
                            dataSourceId:
                                child.type === 'AINode' ||
                                child.type === 'dateTimeRange'
                                    ? child.dataSourceId
                                    : null,
                            typingInputId:
                                child.type === 'typingInput'
                                    ? child.typingInputId
                                    : null,
                            aiNodeId:
                                child.type === 'AINode' ? child.aiNodeId : null,
                            numberInputId:
                                child.type === 'number'
                                    ? child.numberInputId
                                    : null,
                            emailInputId:
                                child.type === 'email'
                                    ? child.emailInputId
                                    : null,
                            phoneInputId:
                                child.type === 'phone'
                                    ? child.phoneInputId
                                    : null,
                            formInputs:
                                child.type === 'form' ? child.inputs : null,
                            title: ['image', 'audio', 'video'].includes(
                                child.type
                            )
                                ? child.title
                                : null,
                            subtitle: ['image', 'audio', 'video'].includes(
                                child.type
                            )
                                ? child.subtitle
                                : null,
                            enhanceText:
                                child.type === 'text'
                                    ? child.enhanceText
                                    : false,
                            buttons:
                                child.type === 'conversationBtn' ||
                                child.type === 'linkBtn'
                                    ? child.buttons
                                    : null,
                            cards:
                                child.type === 'carousel' ? child.cards : null,
                            responseSource:
                                child.type === 'AINode'
                                    ? child.responseSource
                                    : null,
                            language:
                                child.type === 'AINode' ? child.language : null,
                            model: child.type === 'AINode' ? child.model : null,
                            prompt:
                                child.type === 'AINode' ? child.prompt : null,
                            instructions:
                                child.type === 'AINode'
                                    ? child.instructions
                                    : null,
                            temperature:
                                child.type === 'AINode'
                                    ? child.temperature
                                    : null,
                            dates:
                                child.type === 'calendar'
                                    ? child.temperature
                                    : null,
                            required: [
                                'input',
                                'number',
                                'email',
                                'typingInput',
                                'phone',
                                'date',
                                'dateTime',
                                'dateTimeRange',
                                'file'
                            ].includes(child.type)
                                ? child.required
                                : null,
                            configured: child.configured,
                            autoplay:
                                child.type === 'video' ? child.autoplay : null,
                            isUploadOrLink:
                                child.type === 'video'
                                    ? child.isUploadOrLink
                                    : null
                        });
                    }
                }

                if (node.type === 'intentNode') {
                    // intent node has intents
                    await this.childNodeModel.create({
                        cardNodeId: n.id,
                        intentId: node.data.intentId
                    });
                }
            }

            for (const edg of edgesToSave) {
                await this.edgeModel.create({
                    agentId,
                    edgeId: edg.id,
                    source: edg.source,
                    sourceHandle: edg.sourceHandle,
                    target: edg.target,
                    ...(edg.targetHandle && { targetHandle: edg.targetHandle })
                });
            }

            return { success: true };
        } catch (error) {
            console.error(error);
            throw new InternalServerErrorException(error);
        }
    }

    saveNodeFile(file: Express.Multer.File): { path: string } {
        if (!file) {
            throw new NotFoundException('File not provided');
        }
        const path = file.path.replace(/\\/g, '/');
        const filePath = `${process.env.SERVER_URL}/${path}`;
        return { path: filePath };
    }

    async getFlow(
        agentId: string
    ): Promise<{ cardNodes: CardNode[]; edges: Edge[] }> {
        try {
            const cardNodes = await this.cardNodeModel.findAll({
                where: { agentId },
                include: [{ model: ChildNode, as: 'childNodes' }],
                order: [
                    ['createdAt', 'ASC'],
                    ['childNodes', 'createdAt', 'ASC']
                ]
            });
            const edges = await this.edgeModel.findAll({
                where: { agentId },
                order: [['createdAt', 'ASC']]
            });
            return { cardNodes, edges };
        } catch (error) {
            console.error('@error', error);
            throw new InternalServerErrorException(error);
        }
    }

    async saveAIConfig(
        saveAIConfigDto: SaveAIConfigDto
    ): Promise<{ status: boolean }> {
        try {
            await this.aiNodeConfigModel.create(saveAIConfigDto as any);
            return { status: true };
        } catch (error) {
            console.error(error);
            throw new InternalServerErrorException(error);
        }
    }

    async getCurrentNodeAndIndex(
        agentId: string,
        convoId: string
    ): Promise<Flow> {
        try {
            const botFlow = await this.botFlowModel.findOne({
                where: { agentId, conversationId: convoId }
            });
            if (!botFlow) {
                throw new NotFoundException('Bot flow not found');
            }
            return botFlow;
        } catch (error) {
            console.error(error);
            if (error instanceof NotFoundException) {
                throw error;
            }
            throw new InternalServerErrorException(error);
        }
    }

    async saveCurrentNodeAndIndex(
        dto: SaveCurrentNodeAndIndexDto
    ): Promise<Flow> {
        const { agentId, convoId, currentCard, childIndex } = dto;
        try {
            let botFlow = await this.botFlowModel.findOne({
                where: { agentId, conversationId: convoId }
            });

            if (!botFlow) {
                botFlow = await this.botFlowModel.create({
                    agentId,
                    conversationId: convoId,
                    currentCard,
                    childIndex
                });
            } else {
                botFlow = await botFlow.update({
                    currentCard,
                    childIndex
                });
            }
            return botFlow;
        } catch (error) {
            console.error(error);
            throw new InternalServerErrorException(error);
        }
    }

    async deleteCurrentNodeIndex(
        dto: DeleteCurrentNodeIndexDto
    ): Promise<{ status: boolean }> {
        const { agentId, convoId } = dto;
        try {
            const deleted = await this.botFlowModel.destroy({
                where: { agentId, conversationId: convoId }
            });
            if (deleted === 0) {
                throw new NotFoundException('Bot flow not found to delete');
            }
            return { status: true };
        } catch (error) {
            console.error(error);
            if (error instanceof NotFoundException) {
                throw error;
            }
            throw new InternalServerErrorException(error);
        }
    }

    async enhanceBotText(dto: EnhanceBotTextDto): Promise<any> {
        try {
            return await this.EnhanceTextChild.enhanceText(dto);
        } catch (error) {
            console.error(error);
            throw new InternalServerErrorException(error);
        }
    }

    async saveBotMessageDelay(
        dto: SaveBotMessageDelayDto
    ): Promise<{ status: boolean; botconfig: AgentConfig }> {
        const { agentId, msgDelaySeconds } = dto;
        try {
            const botConfig = await this.botConfigModel.findOne({
                where: { agentId }
            });
            if (!botConfig) {
                throw new NotFoundException('Bot config not found');
            }
            botConfig.messageDelaySeconds = msgDelaySeconds;
            await botConfig.save();
            return { status: true, botconfig: botConfig };
        } catch (error) {
            console.error(error);
            if (error instanceof NotFoundException) {
                throw error;
            }
            throw new InternalServerErrorException(error);
        }
    }
}
