// SkillsService with userId
import { Injectable } from '@nestjs/common';
import { Skill } from './models/skill.model';
import { SkillCategory } from '../skill-categories/models/skill-category.model';
import { SkillType } from '../skill-types/models/skill-type.model';
import type { CreateSkillDto } from './dto/create-skill.dto';
import type { UpdateSkillDto } from './dto/update-skill.dto';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class SkillsService {
    constructor(
        @InjectModel(Skill)
        private readonly skillModel: typeof Skill
    ) {}

    async create(
        createSkillDto: CreateSkillDto,
        userId: string
    ): Promise<{
        success: boolean;
        message: string;
        data?: Skill;
        error?: string;
    }> {
        try {
            const skill = await this.skillModel.create({
                userId,
                name: createSkillDto.name,
                description: createSkillDto.description ?? '',
                categoryId: createSkillDto.categoryId,
                typeId: createSkillDto.typeId,
                projectId: createSkillDto.projectId
            } as any);

            return {
                success: true,
                message: 'Skill created successfully',
                data: skill
            };
        } catch (error) {
            return {
                success: false,
                message: 'Skill creation failed',
                error: error.message
            };
        }
    }

    async findAll(userId: string): Promise<{
        success: boolean;
        message: string;
        data?: Skill[];
        error?: string;
    }> {
        try {
            const skills = await this.skillModel.findAll({
                where: { userId },
                include: [
                    {
                        model: SkillCategory,
                        as: 'category',
                        where: { userId } // Ensure related category also belongs to user
                    },
                    {
                        model: SkillType,
                        as: 'type',
                        where: { userId } // Ensure related type also belongs to user
                    }
                ],
                order: [['createdAt', 'DESC']]
            });

            return {
                success: true,
                message: 'Skills retrieved successfully',
                data: skills
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to retrieve skills',
                error: error.message
            };
        }
    }

    async findByCategory(
        categoryId: string,
        userId: string
    ): Promise<{
        success: boolean;
        message: string;
        data?: Skill[];
        error?: string;
    }> {
        try {
            const skills = await this.skillModel.findAll({
                where: { userId, categoryId },
                include: [
                    {
                        model: SkillCategory,
                        as: 'category',
                        where: { userId }
                    },
                    {
                        model: SkillType,
                        as: 'type',
                        where: { userId }
                    }
                ],
                order: [['name', 'ASC']]
            });

            return {
                success: true,
                message: 'Skills by category retrieved successfully',
                data: skills
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to retrieve skills by category',
                error: error.message
            };
        }
    }

    async findByType(
        typeId: string,
        userId: string
    ): Promise<{
        success: boolean;
        message: string;
        data?: Skill[];
        error?: string;
    }> {
        try {
            const skills = await this.skillModel.findAll({
                where: { userId, typeId },
                include: [
                    {
                        model: SkillCategory,
                        as: 'category',
                        where: { userId }
                    },
                    {
                        model: SkillType,
                        as: 'type',
                        where: { userId }
                    }
                ],
                order: [['name', 'ASC']]
            });

            return {
                success: true,
                message: 'Skills by type retrieved successfully',
                data: skills
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to retrieve skills by type',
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
        data?: Skill;
        error?: string;
    }> {
        try {
            const skill = await this.skillModel.findOne({
                where: { id, userId },
                include: [
                    {
                        model: SkillCategory,
                        as: 'category',
                        where: { userId }
                    },
                    {
                        model: SkillType,
                        as: 'type',
                        where: { userId }
                    }
                ]
            });

            if (!skill) {
                return {
                    success: false,
                    message: 'Skill not found',
                    error: `Skill with ID ${id} not found for this user`
                };
            }

            return {
                success: true,
                message: 'Skill retrieved successfully',
                data: skill
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to retrieve skill',
                error: error.message
            };
        }
    }

    async update(
        id: string,
        updateSkillDto: UpdateSkillDto,
        userId: string
    ): Promise<{
        success: boolean;
        message: string;
        data?: Skill;
        error?: string;
    }> {
        try {
            const skillResult = await this.findOne(id, userId);
            if (!skillResult.success) {
                return skillResult;
            }

            const skill = skillResult.data!;
            await skill.update(updateSkillDto);

            // Return updated skill with relations
            const updatedSkillResult = await this.findOne(id, userId);

            return {
                success: true,
                message: 'Skill updated successfully',
                data: updatedSkillResult.data
            };
        } catch (error) {
            return {
                success: false,
                message: 'Skill update failed',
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
            const skillResult = await this.findOne(id, userId);
            if (!skillResult.success) {
                return {
                    success: false,
                    message: 'Skill deletion failed',
                    error: skillResult.error
                };
            }

            await skillResult.data!.destroy();

            return {
                success: true,
                message: 'Skill deleted successfully'
            };
        } catch (error) {
            return {
                success: false,
                message: 'Skill deletion failed',
                error: error.message
            };
        }
    }
}
