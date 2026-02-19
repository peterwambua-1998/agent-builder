// SkillTypesService with userId
import { Injectable } from '@nestjs/common';
import { SkillType } from './models/skill-type.model';
import type { CreateSkillTypeDto } from './dto/create-skill-type.dto';
import type { UpdateSkillTypeDto } from './dto/update-skill-type.dto';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class SkillTypesService {
    constructor(
        @InjectModel(SkillType)
        private readonly skillTypeModel: typeof SkillType
    ) {}

    async create(
        createSkillTypeDto: CreateSkillTypeDto,
        userId: string
    ): Promise<{
        success: boolean;
        message: string;
        data?: SkillType;
        error?: string;
    }> {
        try {
            const skillType = await this.skillTypeModel.create({
                userId,
                name: createSkillTypeDto.name,
                description: createSkillTypeDto.description ?? '',
                trainingLevel: createSkillTypeDto.trainingLevel,
                tags: createSkillTypeDto.tags || [],
                projectId: createSkillTypeDto.projectId
            } as any);

            return {
                success: true,
                message: 'Skill type created successfully',
                data: skillType
            };
        } catch (error) {
            console.error(
                'Error creating skill type:',
                createSkillTypeDto,
                error
            );

            return {
                success: false,
                message: 'Skill type creation failed ',
                error: error.message
            };
        }
    }

    async findAll(userId: string): Promise<{
        success: boolean;
        message: string;
        data?: SkillType[];
        error?: string;
    }> {
        try {
            const skillTypes = await this.skillTypeModel.findAll({
                where: { userId },
                order: [['createdAt', 'DESC']]
            });

            return {
                success: true,
                message: 'Skill types retrieved successfully',
                data: skillTypes
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to retrieve skill types',
                error: error.message
            };
        }
    }

    async findByTrainingLevel(
        level: 'basic' | 'intermediate' | 'advanced',
        userId: string
    ): Promise<{
        success: boolean;
        message: string;
        data?: SkillType[];
        error?: string;
    }> {
        try {
            const skillTypes = await this.skillTypeModel.findAll({
                where: { userId, trainingLevel: level },
                order: [['name', 'ASC']]
            });

            return {
                success: true,
                message: `Skill types with ${level} training level retrieved successfully`,
                data: skillTypes
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to retrieve skill types by training level',
                error: error.message
            };
        }
    }

    async findOne(
        id: string,
        userId: string
    ): Promise<{
        success: boolean;
        message: string;
        data?: SkillType;
        error?: string;
    }> {
        try {
            const skillType = await this.skillTypeModel.findOne({
                where: { id, userId }
            });

            if (!skillType) {
                return {
                    success: false,
                    message: 'Skill type not found',
                    error: `Skill type with ID ${id} not found for this user`
                };
            }

            return {
                success: true,
                message: 'Skill type retrieved successfully',
                data: skillType
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to retrieve skill type',
                error: error.message
            };
        }
    }

    async update(
        id: string,
        updateSkillTypeDto: UpdateSkillTypeDto,
        userId: string
    ): Promise<{
        success: boolean;
        message: string;
        data?: SkillType;
        error?: string;
    }> {
        try {
            const skillTypeResult = await this.findOne(id, userId);
            if (!skillTypeResult.success) {
                return skillTypeResult;
            }

            const skillType = skillTypeResult.data!;
            await skillType.update(updateSkillTypeDto);

            return {
                success: true,
                message: 'Skill type updated successfully',
                data: skillType
            };
        } catch (error) {
            return {
                success: false,
                message: 'Skill type update failed',
                error: error.message
            };
        }
    }

    async remove(
        id: string,
        userId: string
    ): Promise<{
        success: boolean;
        message: string;
        error?: string;
    }> {
        try {
            const skillTypeResult = await this.findOne(id, userId);
            if (!skillTypeResult.success) {
                return {
                    success: false,
                    message: 'Skill type deletion failed',
                    error: skillTypeResult.error
                };
            }

            await skillTypeResult.data!.destroy();

            return {
                success: true,
                message: 'Skill type deleted successfully'
            };
        } catch (error) {
            return {
                success: false,
                message: 'Skill type deletion failed',
                error: error.message
            };
        }
    }
}
