import { Injectable, Logger } from '@nestjs/common';
import { PosInventorySync } from '../models/pos-inventory-sync.model';
import type {
    CreatePosInventorySyncDto,
    UpdatePosInventorySyncDto
} from '../dto/pos-inventory-sync.dto';
import {
    PosInventorySyncNotFoundException,
    InvalidSyncDirectionException
} from '../exceptions/pos.exceptions';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class PosInventorySyncService {
    private readonly logger = new Logger(PosInventorySyncService.name);

    constructor(
        @InjectModel(PosInventorySync)
        private readonly posInventorySyncModel: typeof PosInventorySync
    ) {}

    async create(
        createDto: CreatePosInventorySyncDto,
        userId: string,
        projectId: string
    ): Promise<PosInventorySync> {
        try {
            // Validate sync direction
            if (!['inbound', 'outbound'].includes(createDto.sync_direction)) {
                throw new InvalidSyncDirectionException(
                    createDto.sync_direction
                );
            }

            const sync = await this.posInventorySyncModel.create({
                ...createDto,
                userId,
                projectId,
                sync_status: 'Synced',
                synced_at: new Date()
            } as any);

            this.logger.log(
                `Created POS Inventory Sync (ID: ${sync.id}) - Direction: ${sync.sync_direction}`
            );
            return sync;
        } catch (error) {
            this.logger.error(
                `Failed to create POS Inventory Sync: ${error.message}`,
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
    ): Promise<PosInventorySync[]> {
        try {
            const whereClause: any = { userId, projectId };
            if (subscriberPosConfigId) {
                whereClause.subscriber_pos_config_id = subscriberPosConfigId;
            }
            if (syncDirection) {
                whereClause.sync_direction = syncDirection;
            }

            return await this.posInventorySyncModel.findAll({
                where: whereClause,
                include: ['subscriber_pos_config'],
                order: [['created_at', 'DESC']]
            });
        } catch (error) {
            this.logger.error(
                `Failed to fetch POS Inventory Syncs: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    async findOne(
        id: string,
        userId: string,
        projectId: string
    ): Promise<PosInventorySync> {
        try {
            const sync = await this.posInventorySyncModel.findOne({
                where: { id, userId, projectId },
                include: ['subscriber_pos_config']
            });

            if (!sync) {
                throw new PosInventorySyncNotFoundException(id);
            }

            return sync;
        } catch (error) {
            this.logger.error(
                `Failed to fetch POS Inventory Sync ${id}: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    async update(
        id: string,
        updateDto: UpdatePosInventorySyncDto,
        userId: string,
        projectId: string
    ): Promise<PosInventorySync> {
        try {
            const sync = await this.findOne(id, userId, projectId);
            await sync.update(updateDto as any);
            this.logger.log(`Updated POS Inventory Sync (ID: ${id})`);
            return sync;
        } catch (error) {
            this.logger.error(
                `Failed to update POS Inventory Sync ${id}: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    async remove(id: string, userId: string, projectId: string): Promise<void> {
        try {
            const sync = await this.findOne(id, userId, projectId);
            await sync.destroy();
            this.logger.log(`Deleted POS Inventory Sync (ID: ${id})`);
        } catch (error) {
            this.logger.error(
                `Failed to delete POS Inventory Sync ${id}: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    async markAsCompleted(
        id: string,
        userId: string,
        projectId: string,
        newQuantity?: number
    ): Promise<PosInventorySync> {
        try {
            const sync = await this.findOne(id, userId, projectId);
            const updateData: any = {
                sync_status: 'Synced',
                synced_at: new Date()
            };

            if (newQuantity !== undefined) {
                updateData.new_quantity = newQuantity;
            }

            await sync.update(updateData);
            this.logger.log(
                `Marked POS Inventory Sync as completed (ID: ${id})`
            );
            return sync;
        } catch (error) {
            this.logger.error(
                `Failed to mark POS Inventory Sync as completed ${id}: ${error.message}`,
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
    ): Promise<PosInventorySync> {
        try {
            const sync = await this.findOne(id, userId, projectId);
            await sync.update({
                sync_status: 'Failed',
                error_message: errorMessage,
                synced_at: new Date()
            });
            this.logger.log(`Marked POS Inventory Sync as failed (ID: ${id})`);
            return sync;
        } catch (error) {
            this.logger.error(
                `Failed to mark POS Inventory Sync as failed ${id}: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }
}
