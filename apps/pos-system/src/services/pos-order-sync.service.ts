import { Injectable, Logger } from '@nestjs/common';
import { PosOrderSync } from '../models/pos-order-sync.model';
import {
    CreatePosOrderSyncDto,
    UpdatePosOrderSyncDto
} from '../dto/pos-order-sync.dto';
import {
    PosOrderSyncNotFoundException,
    InvalidSyncDirectionException
} from '../exceptions/pos.exceptions';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class PosOrderSyncService {
    private readonly logger = new Logger(PosOrderSyncService.name);

    constructor(
        @InjectModel(PosOrderSync)
        private readonly posOrderSyncModel: typeof PosOrderSync
    ) {}

    async create(
        createDto: CreatePosOrderSyncDto,
        userId: string,
        projectId: string
    ): Promise<PosOrderSync> {
        try {
            // Validate sync direction
            if (!['inbound', 'outbound'].includes(createDto.sync_direction)) {
                throw new InvalidSyncDirectionException(
                    createDto.sync_direction
                );
            }

            const sync = await this.posOrderSyncModel.create({
                ...createDto,
                userId,
                projectId
            } as any);

            this.logger.log(
                `Created POS Order Sync (ID: ${sync.id}) - Direction: ${sync.sync_direction}`
            );
            return sync;
        } catch (error) {
            this.logger.error(
                `Failed to create POS Order Sync: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    async findAll(
        userId: string,
        projectId: string,
        subscriberPosConfigId?: string,
        syncDirection?: string
    ): Promise<PosOrderSync[]> {
        try {
            const whereClause: any = { userId, projectId };
            if (subscriberPosConfigId) {
                whereClause.subscriber_pos_config_id = subscriberPosConfigId;
            }
            if (syncDirection) {
                whereClause.sync_direction = syncDirection;
            }

            return await this.posOrderSyncModel.findAll({
                where: whereClause,
                include: ['subscriber_pos_config'],
                order: [['created_at', 'DESC']]
            });
        } catch (error) {
            this.logger.error(
                `Failed to fetch POS Order Syncs: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    async findOne(
        id: string,
        userId: string,
        projectId: string
    ): Promise<PosOrderSync> {
        try {
            const sync = await this.posOrderSyncModel.findOne({
                where: { id, userId, projectId },
                include: ['subscriber_pos_config']
            });

            if (!sync) {
                throw new PosOrderSyncNotFoundException(id);
            }

            return sync;
        } catch (error) {
            this.logger.error(
                `Failed to fetch POS Order Sync ${id}: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    async update(
        id: string,
        updateDto: UpdatePosOrderSyncDto,
        userId: string,
        projectId: string
    ): Promise<PosOrderSync> {
        try {
            const sync = await this.findOne(id, userId, projectId);
            await sync.update(updateDto as any);
            this.logger.log(`Updated POS Order Sync (ID: ${id})`);
            return sync;
        } catch (error) {
            this.logger.error(
                `Failed to update POS Order Sync ${id}: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    async remove(id: string, userId: string, projectId: string): Promise<void> {
        try {
            const sync = await this.findOne(id, userId, projectId);
            await sync.destroy();
            this.logger.log(`Deleted POS Order Sync (ID: ${id})`);
        } catch (error) {
            this.logger.error(
                `Failed to delete POS Order Sync ${id}: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    async markAsCompleted(
        id: string,
        userId: string,
        projectId: string,
        syncData?: any
    ): Promise<PosOrderSync> {
        try {
            const sync = await this.findOne(id, userId, projectId);
            const updateData: any = {
                sync_status: 'Completed',
                synced_at: new Date()
            };

            if (syncData) {
                updateData.sync_data = syncData;
            }

            await sync.update(updateData);
            this.logger.log(`Marked POS Order Sync as completed (ID: ${id})`);
            return sync;
        } catch (error) {
            this.logger.error(
                `Failed to mark POS Order Sync as completed ${id}: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    async markAsFailed(
        id: string,
        userId: string,
        projectId: string,
        errorMessage: string
    ): Promise<PosOrderSync> {
        try {
            const sync = await this.findOne(id, userId, projectId);
            await sync.update({
                sync_status: 'Failed',
                error_message: errorMessage,
                synced_at: new Date()
            });
            this.logger.log(`Marked POS Order Sync as failed (ID: ${id})`);
            return sync;
        } catch (error) {
            this.logger.error(
                `Failed to mark POS Order Sync as failed ${id}: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }
}
