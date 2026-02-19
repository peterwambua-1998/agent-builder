import { Injectable, Logger } from '@nestjs/common';
import { PosProductMapping } from '../models/pos-product-mapping.model';
import type {
    CreatePosProductMappingDto,
    UpdatePosProductMappingDto
} from '../dto/pos-product-mapping.dto';
import { PosProductMappingNotFoundException } from '../exceptions/pos.exceptions';
import type { Sequelize } from 'sequelize-typescript';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class PosProductMappingService {
    private readonly logger = new Logger(PosProductMappingService.name);

    constructor(
        @InjectModel(PosProductMapping)
        private readonly posProductMappingModel: typeof PosProductMapping
    ) {}

    async create(
        createDto: CreatePosProductMappingDto,
        userId: string,
        projectId: string
    ): Promise<PosProductMapping> {
        try {
            const mapping = await this.posProductMappingModel.create({
                ...createDto,
                userId,
                projectId
            } as any);

            this.logger.log(`Created POS Product Mapping (ID: ${mapping.id})`);
            return mapping;
        } catch (error) {
            this.logger.error(
                `Failed to create POS Product Mapping: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    async findAll(
        userId: string,
        projectId: string,
        subscriberPosConfigId?: string
    ): Promise<PosProductMapping[]> {
        try {
            const whereClause: any = { userId, projectId };
            if (subscriberPosConfigId) {
                whereClause.subscriber_pos_config_id = subscriberPosConfigId;
            }

            return await this.posProductMappingModel.findAll({
                where: whereClause,
                include: ['subscriber_pos_config'],
                order: [['created_at', 'DESC']]
            });
        } catch (error) {
            this.logger.error(
                `Failed to fetch POS Product Mappings: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    async findOne(
        id: string,
        userId: string,
        projectId: string
    ): Promise<PosProductMapping> {
        try {
            const mapping = await this.posProductMappingModel.findOne({
                where: { id, userId, projectId },
                include: ['subscriber_pos_config']
            });

            if (!mapping) {
                throw new PosProductMappingNotFoundException(id);
            }

            return mapping;
        } catch (error) {
            this.logger.error(
                `Failed to fetch POS Product Mapping ${id}: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    async update(
        id: string,
        updateDto: UpdatePosProductMappingDto,
        userId: string,
        projectId: string
    ): Promise<PosProductMapping> {
        try {
            const mapping = await this.findOne(id, userId, projectId);
            await mapping.update(updateDto);
            this.logger.log(`Updated POS Product Mapping (ID: ${id})`);
            return mapping;
        } catch (error) {
            this.logger.error(
                `Failed to update POS Product Mapping ${id}: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    async remove(id: string, userId: string, projectId: string): Promise<void> {
        try {
            const mapping = await this.findOne(id, userId, projectId);
            await mapping.destroy();
            this.logger.log(`Deleted POS Product Mapping (ID: ${id})`);
        } catch (error) {
            this.logger.error(
                `Failed to delete POS Product Mapping ${id}: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    async updateLastSync(
        id: string,
        userId: string,
        projectId: string
    ): Promise<PosProductMapping> {
        try {
            const mapping = await this.findOne(id, userId, projectId);
            await mapping.update({ last_sync_at: new Date() });
            return mapping;
        } catch (error) {
            this.logger.error(
                `Failed to update last sync for Mapping ${id}: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    async syncAllProductMappings(
        userId: string,
        projectId: string,
        subscriberPosConfigId?: string
    ): Promise<number> {
        try {
            const whereClause: any = { userId, projectId };
            if (subscriberPosConfigId) {
                whereClause.subscriber_pos_config_id = subscriberPosConfigId;
            }

            const [affectedCount] = await this.posProductMappingModel.update(
                { last_sync_at: new Date() },
                { where: whereClause }
            );

            this.logger.log(
                `Updated last_sync_at for ${affectedCount} POS Product Mappings`
            );
            return affectedCount;
        } catch (error) {
            this.logger.error(
                `Failed to sync all product mappings: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    async findByPosProductId(
        posProductId: string,
        subscriberPosConfigId: string,
        userId: string,
        projectId: string
    ): Promise<PosProductMapping | null> {
        try {
            return await this.posProductMappingModel.findOne({
                where: {
                    pos_product_id: posProductId,
                    subscriber_pos_config_id: subscriberPosConfigId,
                    userId,
                    projectId
                },
                include: ['subscriber_pos_config']
            });
        } catch (error) {
            this.logger.error(
                `Failed to find mapping by POS Product ID: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }
}
