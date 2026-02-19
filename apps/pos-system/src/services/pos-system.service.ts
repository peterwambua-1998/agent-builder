import { Injectable, Logger } from '@nestjs/common';
import { PosSystem } from '../models/pos-system.model';
import type {
    CreatePosSystemDto,
    UpdatePosSystemDto
} from '../dto/pos-system.dto';
import {
    PosSystemNotFoundException,
    DuplicatePosSystemException
} from '../exceptions/pos.exceptions';
import { Op } from 'sequelize';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class PosSystemService {
    private readonly logger = new Logger(PosSystemService.name);

    constructor(
        @InjectModel(PosSystem)
        private readonly posSystemModel: typeof PosSystem
    ) {}

    async create(
        createPosSystemDto: CreatePosSystemDto,
        userId: string,
        projectId: string
    ): Promise<PosSystem> {
        try {
            // Check for duplicate name within the same project
            const existingSystem = await this.posSystemModel.findOne({
                where: {
                    name: createPosSystemDto.name,
                    userId,
                    projectId
                }
            });

            if (existingSystem) {
                throw new DuplicatePosSystemException(createPosSystemDto.name);
            }

            const posSystem = await this.posSystemModel.create({
                ...createPosSystemDto,
                userId,
                projectId
            } as any);

            this.logger.log(
                `Created POS System: ${posSystem.name} (ID: ${posSystem.id})`
            );
            return posSystem;
        } catch (error) {
            this.logger.error(
                `Failed to create POS System: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    async findAll(
        userId: string,
        projectId: string,
        activeOnly = false
    ): Promise<PosSystem[]> {
        try {
            const whereClause: any = { userId, projectId };
            if (activeOnly) {
                whereClause.is_active = true;
            }

            return await this.posSystemModel.findAll({
                where: whereClause,
                order: [['name', 'ASC']],
                include: ['subscriber_configs']
            });
        } catch (error) {
            this.logger.error(
                `Failed to fetch POS Systems: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    async findOne(
        id: string,
        userId: string,
        projectId: string
    ): Promise<PosSystem> {
        try {
            const posSystem = await this.posSystemModel.findOne({
                where: { id, userId, projectId },
                include: ['subscriber_configs']
            });

            if (!posSystem) {
                throw new PosSystemNotFoundException(id);
            }

            return posSystem;
        } catch (error) {
            this.logger.error(
                `Failed to fetch POS System ${id}: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    async update(
        id: string,
        updatePosSystemDto: UpdatePosSystemDto,
        userId: string,
        projectId: string
    ): Promise<PosSystem> {
        try {
            const posSystem = await this.findOne(id, userId, projectId);

            // Check for duplicate name if name is being updated
            if (
                updatePosSystemDto.name &&
                updatePosSystemDto.name !== posSystem.name
            ) {
                const existingSystem = await this.posSystemModel.findOne({
                    where: {
                        name: updatePosSystemDto.name,
                        id: { [Op.ne]: id },
                        userId,
                        projectId
                    }
                });

                if (existingSystem) {
                    throw new DuplicatePosSystemException(
                        updatePosSystemDto.name
                    );
                }
            }

            await posSystem.update(updatePosSystemDto);
            this.logger.log(
                `Updated POS System: ${posSystem.name} (ID: ${id})`
            );
            return posSystem;
        } catch (error) {
            this.logger.error(
                `Failed to update POS System ${id}: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    async remove(id: string, userId: string, projectId: string): Promise<void> {
        try {
            const posSystem = await this.findOne(id, userId, projectId);
            await posSystem.destroy();
            this.logger.log(
                `Deleted POS System: ${posSystem.name} (ID: ${id})`
            );
        } catch (error) {
            this.logger.error(
                `Failed to delete POS System ${id}: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    async toggleActive(
        id: string,
        userId: string,
        projectId: string
    ): Promise<PosSystem> {
        try {
            const posSystem = await this.findOne(id, userId, projectId);
            await posSystem.update({ is_active: !posSystem.is_active });
            this.logger.log(
                `Toggled POS System active status: ${posSystem.name} (ID: ${id}) - Active: ${posSystem.is_active}`
            );
            return posSystem;
        } catch (error) {
            this.logger.error(
                `Failed to toggle POS System ${id}: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }
}
