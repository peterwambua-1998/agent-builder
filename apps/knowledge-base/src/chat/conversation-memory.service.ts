import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { ConversationHistoryModel } from '../models/conversation-history.model';
import { ConfigService } from '@nestjs/config';
import { AIMessage, BaseMessage, HumanMessage } from '@langchain/core/messages';
import { Op } from 'sequelize';

export interface RagConfig {
    openai: {
        apiKey: string;
        modelName: string;
        temperature: number;
    };
    postgres: {
        host: string;
        port: number;
        username: string;
        password: string;
        database: string;
        dialect: 'postgres';
        logging: boolean;
    };
    vectorStore: {
        tableName: string;
        collectionName: string;
        dimensions: number;
    };
    memory: {
        maxTokens: number;
        summaryTokenThreshold: number;
    };
}

@Injectable()
export class ConversationMemoryService {
    private readonly logger = new Logger(ConversationMemoryService.name);

    constructor(
        @InjectModel(ConversationHistoryModel)
        private readonly historyModel: typeof ConversationHistoryModel,
        private readonly configService: ConfigService
    ) {}

    async saveMessage(
        sessionId: string,
        message: string,
        role: 'user' | 'assistant' | 'system',
        metadata?: Record<string, any>
    ): Promise<ConversationHistoryModel> {
        try {
            const historyEntry = await this.historyModel.create({
                session_id: sessionId,
                message,
                role,
                metadata
            } as any);

            this.logger.debug(
                `Saved ${role} message for session: ${sessionId}`
            );
            return historyEntry;
        } catch (error) {
            this.logger.error(`Error saving message: ${error.message}`);
            throw error;
        }
    }

    async getConversationHistory(
        sessionId: string,
        limit: number = 50
    ): Promise<BaseMessage[]> {
        try {
            const history = await this.historyModel.findAll({
                where: { session_id: sessionId },
                order: [['created_at', 'ASC']],
                limit
            });

            return history.map((entry) => {
                return entry.role === 'user'
                    ? new HumanMessage(entry.message)
                    : new AIMessage(entry.message);
            });
        } catch (error) {
            this.logger.error(
                `Error retrieving conversation history: ${error.message}`
            );
            return [];
        }
    }

    async getConversationHistoryRaw(
        sessionId: string,
        limit: number = 50
    ): Promise<ConversationHistoryModel[]> {
        try {
            return await this.historyModel.findAll({
                where: { session_id: sessionId },
                order: [['created_at', 'DESC']],
                limit
            });
        } catch (error) {
            this.logger.error(
                `Error retrieving raw conversation history: ${error.message}`
            );
            return [];
        }
    }

    async trimConversationMemory(sessionId: string): Promise<void> {
        try {
            const memoryConfig = this.configService.get('memory');
            const totalMessages = await this.historyModel.count({
                where: { session_id: sessionId }
            });

            if (totalMessages > memoryConfig.summaryTokenThreshold) {
                const messagesToKeep = Math.floor(
                    memoryConfig.summaryTokenThreshold / 2
                );

                // Get the oldest messages to delete
                const messagesToDelete = await this.historyModel.findAll({
                    where: { session_id: sessionId },
                    order: [['created_at', 'ASC']],
                    limit: totalMessages - messagesToKeep,
                    attributes: ['id']
                });

                if (messagesToDelete.length > 0) {
                    await this.historyModel.destroy({
                        where: {
                            id: {
                                [Op.in]: messagesToDelete.map((msg) => msg.id)
                            }
                        }
                    });

                    this.logger.log(
                        `Trimmed ${messagesToDelete.length} old messages for session ${sessionId}`
                    );
                }
            }
        } catch (error) {
            this.logger.error(
                `Error trimming conversation memory: ${error.message}`
            );
        }
    }

    async deleteConversationHistory(sessionId: string): Promise<void> {
        try {
            const deletedCount = await this.historyModel.destroy({
                where: { session_id: sessionId }
            });
            this.logger.log(
                `Deleted ${deletedCount} messages for session: ${sessionId}`
            );
        } catch (error) {
            this.logger.error(
                `Error deleting conversation history: ${error.message}`
            );
            throw error;
        }
    }

    async getSessionStats(sessionId: string): Promise<{
        totalMessages: number;
        userMessages: number;
        assistantMessages: number;
        firstMessage: Date | null;
        lastMessage: Date | null;
    }> {
        try {
            const [
                totalMessages,
                userMessages,
                assistantMessages,
                firstMessage,
                lastMessage
            ] = await Promise.all([
                this.historyModel.count({ where: { session_id: sessionId } }),
                this.historyModel.count({
                    where: { session_id: sessionId, role: 'user' }
                }),
                this.historyModel.count({
                    where: { session_id: sessionId, role: 'assistant' }
                }),
                this.historyModel.findOne({
                    where: { session_id: sessionId },
                    order: [['created_at', 'ASC']],
                    attributes: ['created_at']
                }),
                this.historyModel.findOne({
                    where: { session_id: sessionId },
                    order: [['created_at', 'DESC']],
                    attributes: ['created_at']
                })
            ]);

            return {
                totalMessages,
                userMessages,
                assistantMessages,
                firstMessage: firstMessage?.created_at || null,
                lastMessage: lastMessage?.created_at || null
            };
        } catch (error) {
            this.logger.error(`Error getting session stats: ${error.message}`);
            throw error;
        }
    }
}
