import { BaseCheckpointSaver } from '@langchain/langgraph';
import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { CheckpointModel } from '../models/checkpoint-model';
import { RunnableConfig } from '@langchain/core/runnables';
import { PendingWrite } from '@langchain/langgraph-checkpoint';

@Injectable()
export class PostgresCheckpointer extends BaseCheckpointSaver {
    private readonly logger = new Logger(PostgresCheckpointer.name);

    constructor(
        @InjectModel(CheckpointModel)
        private readonly checkpointModel: typeof CheckpointModel
    ) {
        super();
    }

    async getTuple(config: {
        configurable?: { thread_id: string; checkpoint_ns?: string };
    }): Promise<any> {
        try {
            const threadId = config.configurable?.thread_id;
            const checkpointNs =
                config.configurable?.checkpoint_ns || 'default';

            if (!threadId) return undefined;

            const checkpoint = await this.checkpointModel.findOne({
                where: {
                    thread_id: threadId,
                    checkpoint_ns: checkpointNs
                },
                order: [['updated_at', 'DESC']]
            });

            if (!checkpoint) return undefined;

            return {
                config,
                checkpoint: checkpoint.checkpoint,
                metadata: checkpoint.metadata,
                parent_config: null
            };
        } catch (error) {
            this.logger.error(`Error retrieving checkpoint: ${error.message}`);
            return undefined;
        }
    }

    async *list(
        config: {
            configurable?: { thread_id: string; checkpoint_ns?: string };
        },
        options?: { before?: any; limit?: number }
    ): AsyncGenerator<any> {
        try {
            const threadId = config.configurable?.thread_id;
            const checkpointNs =
                config.configurable?.checkpoint_ns || 'default';

            if (!threadId) return;

            const findOptions: any = {
                where: {
                    thread_id: threadId,
                    checkpoint_ns: checkpointNs
                },
                order: [['updated_at', 'DESC']]
            };

            if (options?.limit) {
                findOptions.limit = options.limit;
            }

            const checkpoints = await this.checkpointModel.findAll(findOptions);

            for (const checkpoint of checkpoints) {
                yield {
                    config,
                    checkpoint: checkpoint.checkpoint,
                    metadata: checkpoint.metadata,
                    parent_config: null
                };
            }
        } catch (error) {
            this.logger.error(`Error listing checkpoints: ${error.message}`);
        }
    }

    async put(
        config: {
            configurable?: { thread_id: string; checkpoint_ns?: string };
        },
        checkpoint: any,
        metadata: any
    ): Promise<any> {
        try {
            const threadId = config.configurable?.thread_id;
            const checkpointNs =
                config.configurable?.checkpoint_ns || 'default';

            if (!threadId) {
                throw new Error('thread_id is required');
            }

            await this.checkpointModel.upsert({
                thread_id: threadId,
                checkpoint_ns: checkpointNs,
                checkpoint,
                metadata
            } as any);

            return {
                configurable: {
                    thread_id: threadId,
                    checkpoint_ns: checkpointNs
                }
            };
        } catch (error) {
            this.logger.error(`Error saving checkpoint: ${error.message}`);
            throw error;
        }
    }

    async deleteThread(threadId: string): Promise<void> {
        try {
            await this.checkpointModel.destroy({
                where: { thread_id: threadId }
            });
            this.logger.log(`Deleted checkpoints for thread: ${threadId}`);
        } catch (error) {
            this.logger.error(
                `Error deleting thread checkpoints: ${error.message}`
            );
            throw error;
        }
    }

    async putWrites(
        config: RunnableConfig,
        writes: PendingWrite[],
        taskId: string
    ): Promise<void> {
        this.logger.log(writes);
    }
}
