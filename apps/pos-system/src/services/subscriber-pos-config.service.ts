import { Injectable, Logger } from '@nestjs/common';
import type {
    CreateSubscriberPosConfigDto,
    UpdateSubscriberPosConfigDto
} from '../dto/subscriber-pos-config.dto';
import {
    SubscriberPosConfigNotFoundException,
    DuplicateSubscriberPosConfigException
} from '../exceptions/pos.exceptions';
import { SubscriberPosConfig } from '../models/subscriber-pos-config.model';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class SubscriberPosConfigService {
    private readonly logger = new Logger(SubscriberPosConfigService.name);

    constructor(
        @InjectModel(SubscriberPosConfig)
        private readonly subscriberPosConfigModel: typeof SubscriberPosConfig
    ) {}
    async create(
        createDto: CreateSubscriberPosConfigDto,
        userId: string,
        projectId: string
    ): Promise<any> {
        try {
            // Check for duplicate subscriber-pos system combination
            const existingConfig = await this.subscriberPosConfigModel.findOne({
                where: {
                    subscriber_id: createDto.subscriber_id,
                    pos_system_id: createDto.pos_system_id,
                    userId,
                    projectId
                }
            });

            if (existingConfig) {
                throw new DuplicateSubscriberPosConfigException(
                    createDto.subscriber_id,
                    createDto.pos_system_id
                );
            }

            const config = await this.subscriberPosConfigModel.create({
                ...createDto,
                userId,
                projectId
            } as any);

            this.logger.log(`Created Subscriber POS Config (ID: ${config.id})`);
            return config;
        } catch (error) {
            this.logger.error(
                `Failed to create Subscriber POS Config: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    async findAll(
        userId: string,
        projectId: string,
        subscriberId?: string
    ): Promise<any[]> {
        try {
            const whereClause: any = { userId, projectId };
            if (subscriberId) {
                whereClause.subscriber_id = subscriberId;
            }

            return await this.subscriberPosConfigModel.findAll({
                where: whereClause,
                include: [
                    'pos_system',
                    'product_mappings',
                    'order_syncs',
                    'inventory_syncs',
                    'sync_tasks'
                ],
                order: [['created_at', 'DESC']]
            });
        } catch (error) {
            this.logger.error(
                `Failed to fetch Subscriber POS Configs: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    async findOne(id: string, userId: string, projectId: string): Promise<any> {
        try {
            const config = await this.subscriberPosConfigModel.findOne({
                where: { id, userId, projectId },
                include: [
                    'pos_system',
                    'product_mappings',
                    'order_syncs',
                    'inventory_syncs',
                    'sync_tasks'
                ]
            });

            if (!config) {
                throw new SubscriberPosConfigNotFoundException(id);
            }

            return config;
        } catch (error) {
            this.logger.error(
                `Failed to fetch Subscriber POS Config ${id}: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    async update(
        id: string,
        updateDto: UpdateSubscriberPosConfigDto,
        userId: string,
        projectId: string
    ): Promise<any> {
        try {
            const config = await this.findOne(id, userId, projectId);
            await config.update(updateDto);
            this.logger.log(`Updated Subscriber POS Config (ID: ${id})`);
            return config;
        } catch (error) {
            this.logger.error(
                `Failed to update Subscriber POS Config ${id}: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    async remove(id: string, userId: string, projectId: string): Promise<void> {
        try {
            const config = await this.findOne(id, userId, projectId);
            await config.destroy();
            this.logger.log(`Deleted Subscriber POS Config (ID: ${id})`);
        } catch (error) {
            this.logger.error(
                `Failed to delete Subscriber POS Config ${id}: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    async updateLastSync(
        id: string,
        userId: string,
        projectId: string
    ): Promise<any> {
        try {
            const config = await this.findOne(id, userId, projectId);
            await config.update({ last_sync_at: new Date() });
            return config;
        } catch (error) {
            this.logger.error(
                `Failed to update last sync for Config ${id}: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }
}
