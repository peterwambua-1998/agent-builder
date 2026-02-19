import { BadRequestException, Controller, Logger } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';
import { InjectModel } from '@nestjs/sequelize';
import { isUUID } from 'class-validator';
import { PosProductMapping } from '../models/pos-product-mapping.model';
import type {
    CreatePosProductMappingDto,
    UpdatePosProductMappingDto
} from '../dto/pos-product-mapping.dto';
import { PosProductMappingNotFoundException } from '../exceptions/pos.exceptions';

@Controller()
export class PosProductMappingController {
    private readonly logger = new Logger(PosProductMappingController.name);

    constructor(
        @InjectModel(PosProductMapping)
        private readonly posProductMappingModel: typeof PosProductMapping
    ) {}

    @MessagePattern('pos.product-mappings.create')
    async create(data: {
        createDto: CreatePosProductMappingDto;
        userId: string;
        projectId: string;
    }) {
        try {
            const mapping = await this.posProductMappingModel.create({
                ...data.createDto,
                userId: data.userId,
                projectId: data.projectId
            } as any);

            this.logger.log(`Created POS Product Mapping (ID: ${mapping.id})`);

            return {
                success: true,
                message: 'POS Product Mapping created successfully',
                data: mapping
            };
        } catch (error) {
            this.logger.error(
                `Failed to create POS Product Mapping: ${error.message}`,
                error.stack
            );
            return {
                success: false,
                message:
                    error.message || 'Failed to create POS Product Mapping',
                error: error.message,
                status: error.status || 500
            };
        }
    }

    @MessagePattern('pos.product-mappings.syncAll')
    async syncAll(data: {
        userId: string;
        projectId: string;
        subscriberPosConfigId?: string;
    }) {
        if (!data.userId || !isUUID(data.userId)) {
            throw new BadRequestException(
                'Invalid userId: must be a valid UUID'
            );
        }
        if (!data.projectId || !isUUID(data.projectId)) {
            throw new BadRequestException(
                'Invalid projectId: must be a valid UUID'
            );
        }
        if (data.subscriberPosConfigId && !isUUID(data.subscriberPosConfigId)) {
            throw new BadRequestException(
                'Invalid subscriberPosConfigId: must be a valid UUID'
            );
        }

        console.log('Received data for syncAllProductMappings:', data);

        try {
            const whereClause: any = {
                userId: data.userId,
                projectId: data.projectId
            };
            if (data.subscriberPosConfigId) {
                whereClause.subscriber_pos_config_id =
                    data.subscriberPosConfigId;
            }

            const [affectedCount] = await this.posProductMappingModel.update(
                { last_sync_at: new Date() },
                { where: whereClause }
            );

            this.logger.log(
                `Updated last_sync_at for ${affectedCount} POS Product Mappings`
            );

            return {
                success: true,
                message: `Successfully synced ${affectedCount} POS Product Mappings`,
                data: { affectedCount }
            };
        } catch (error) {
            this.logger.error(
                `Failed to sync all product mappings: ${error.message}`,
                error.stack
            );
            return {
                success: false,
                message: error.message || 'Failed to sync POS Product Mappings',
                error: error.message,
                status: error.status || 500
            };
        }
    }

    @MessagePattern('pos.product-mappings.findAll')
    async findAll(data: {
        userId: string;
        projectId: string;
        subscriberPosConfigId?: string;
    }) {
        try {
            const whereClause: any = {
                userId: data.userId,
                projectId: data.projectId
            };
            if (data.subscriberPosConfigId) {
                whereClause.subscriber_pos_config_id =
                    data.subscriberPosConfigId;
            }

            const result = await this.posProductMappingModel.findAll({
                where: whereClause,
                include: ['subscriber_pos_config'],
                order: [['created_at', 'DESC']]
            });

            return {
                success: true,
                message: 'POS Product Mappings retrieved successfully',
                data: result
            };
        } catch (error) {
            this.logger.error(
                `Failed to fetch POS Product Mappings: ${error.message}`,
                error.stack
            );
            return {
                success: false,
                message:
                    error.message || 'Failed to retrieve POS Product Mappings',
                error: error.message,
                status: error.status || 500
            };
        }
    }

    @MessagePattern('pos.product-mappings.findOne')
    async findOne(data: { id: string; userId: string; projectId: string }) {
        try {
            const mapping = await this.posProductMappingModel.findOne({
                where: {
                    id: data.id,
                    userId: data.userId,
                    projectId: data.projectId
                },
                include: ['subscriber_pos_config']
            });

            if (!mapping) {
                throw new PosProductMappingNotFoundException(data.id);
            }

            return {
                success: true,
                message: 'POS Product Mapping retrieved successfully',
                data: mapping
            };
        } catch (error) {
            this.logger.error(
                `Failed to fetch POS Product Mapping ${data.id}: ${error.message}`,
                error.stack
            );
            return {
                success: false,
                message:
                    error.message || 'Failed to retrieve POS Product Mapping',
                error: error.message,
                status: error.status || 500
            };
        }
    }

    @MessagePattern('pos.product-mappings.update')
    async update(data: {
        id: string;
        updateDto: UpdatePosProductMappingDto;
        userId: string;
        projectId: string;
    }) {
        try {
            // First find the mapping
            const mapping = await this.posProductMappingModel.findOne({
                where: {
                    id: data.id,
                    userId: data.userId,
                    projectId: data.projectId
                },
                include: ['subscriber_pos_config']
            });

            if (!mapping) {
                throw new PosProductMappingNotFoundException(data.id);
            }

            // Update the mapping
            await mapping.update(data.updateDto);
            this.logger.log(`Updated POS Product Mapping (ID: ${data.id})`);

            return {
                success: true,
                message: 'POS Product Mapping updated successfully',
                data: mapping
            };
        } catch (error) {
            this.logger.error(
                `Failed to update POS Product Mapping ${data.id}: ${error.message}`,
                error.stack
            );
            return {
                success: false,
                message:
                    error.message || 'Failed to update POS Product Mapping',
                error: error.message,
                status: error.status || 500
            };
        }
    }

    @MessagePattern('pos.product-mappings.remove')
    async remove(data: { id: string; userId: string; projectId: string }) {
        try {
            // First find the mapping
            const mapping = await this.posProductMappingModel.findOne({
                where: {
                    id: data.id,
                    userId: data.userId,
                    projectId: data.projectId
                },
                include: ['subscriber_pos_config']
            });

            if (!mapping) {
                throw new PosProductMappingNotFoundException(data.id);
            }

            // Delete the mapping
            await mapping.destroy();
            this.logger.log(`Deleted POS Product Mapping (ID: ${data.id})`);

            return {
                success: true,
                message: 'POS Product Mapping deleted successfully'
            };
        } catch (error) {
            this.logger.error(
                `Failed to delete POS Product Mapping ${data.id}: ${error.message}`,
                error.stack
            );
            return {
                success: false,
                message:
                    error.message || 'Failed to delete POS Product Mapping',
                error: error.message,
                status: error.status || 500
            };
        }
    }

    @MessagePattern('pos.product-mappings.updateLastSync')
    async updateLastSync(data: {
        id: string;
        userId: string;
        projectId: string;
    }) {
        try {
            // First find the mapping
            const mapping = await this.posProductMappingModel.findOne({
                where: {
                    id: data.id,
                    userId: data.userId,
                    projectId: data.projectId
                },
                include: ['subscriber_pos_config']
            });

            if (!mapping) {
                throw new PosProductMappingNotFoundException(data.id);
            }

            // Update last sync timestamp
            await mapping.update({ last_sync_at: new Date() });

            return {
                success: true,
                message: 'POS Product Mapping last sync updated successfully',
                data: mapping
            };
        } catch (error) {
            this.logger.error(
                `Failed to update last sync for Mapping ${data.id}: ${error.message}`,
                error.stack
            );
            return {
                success: false,
                message: error.message || 'Failed to update last sync',
                error: error.message,
                status: error.status || 500
            };
        }
    }

    @MessagePattern('pos.product-mappings.findByPosProductId')
    async findByPosProductId(data: {
        posProductId: string;
        subscriberPosConfigId: string;
        userId: string;
        projectId: string;
    }) {
        try {
            const result = await this.posProductMappingModel.findOne({
                where: {
                    pos_product_id: data.posProductId,
                    subscriber_pos_config_id: data.subscriberPosConfigId,
                    userId: data.userId,
                    projectId: data.projectId
                },
                include: ['subscriber_pos_config']
            });

            return {
                success: true,
                message: 'POS Product Mapping found successfully',
                data: result
            };
        } catch (error) {
            this.logger.error(
                `Failed to find mapping by POS Product ID: ${error.message}`,
                error.stack
            );
            return {
                success: false,
                message: error.message || 'Failed to find POS Product Mapping',
                error: error.message,
                status: error.status || 500
            };
        }
    }
}
