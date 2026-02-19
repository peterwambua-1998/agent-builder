// SkillCategoriesService with userId
import { Injectable } from '@nestjs/common';
import { SkillCategory } from './models/skill-category.model';
import type { CreateSkillCategoryDto } from './dto/create-skill-category.dto';
import type { UpdateSkillCategoryDto } from './dto/update-skill-category.dto';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class SkillCategoriesService {
    constructor(
        @InjectModel(SkillCategory)
        private categoryModel: typeof SkillCategory
    ) {}

    async create(
        createCategoryDto: CreateSkillCategoryDto,
        userId: string
    ): Promise<{
        success: boolean;
        message: string;
        data?: SkillCategory;
        error?: string;
    }> {
        try {
            // Check if category with same name already exists for this user
            const existingCategory = await this.categoryModel.findOne({
                where: { name: createCategoryDto.name, userId }
            });

            if (existingCategory) {
                return {
                    success: false,
                    message: 'Category creation failed',
                    error: `Category with name '${createCategoryDto.name}' already exists`
                };
            }

            // Create the object to be inserted
            const dataToInsert = {
                userId,
                name: createCategoryDto.name,
                description: createCategoryDto.description ?? '',
                status: createCategoryDto.status || 'active',
                projectId: createCategoryDto.projectId
            };

            console.log(
                'Data to insert:',
                JSON.stringify(dataToInsert, null, 2)
            );

            const category = await this.categoryModel.create(
                dataToInsert as any
            );

            return {
                success: true,
                message: 'Category created successfully',
                data: category
            };
        } catch (error) {
            console.error('Full error object:', error);
            return {
                success: false,
                message: 'Category creation failed',
                error: error.message
            };
        }
    }

    async findAll(userId: string): Promise<{
        success: boolean;
        message: string;
        data?: SkillCategory[];
        error?: string;
    }> {
        try {
            const categories = await this.categoryModel.findAll({
                where: { userId },
                order: [['createdAt', 'DESC']]
            });

            return {
                success: true,
                message: 'Categories retrieved successfully',
                data: categories
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to retrieve categories',
                error: error.message
            };
        }
    }

    async findActive(userId: string): Promise<{
        success: boolean;
        message: string;
        data?: SkillCategory[];
        error?: string;
    }> {
        try {
            const categories = await this.categoryModel.findAll({
                where: { userId, status: 'active' },
                order: [['name', 'ASC']]
            });

            return {
                success: true,
                message: 'Active categories retrieved successfully',
                data: categories
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to retrieve active categories',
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
        data?: SkillCategory;
        error?: string;
    }> {
        try {
            const category = await this.categoryModel.findOne({
                where: { id, userId }
            });

            if (!category) {
                return {
                    success: false,
                    message: 'Category not found',
                    error: `Category with ID ${id} not found for this user`
                };
            }

            return {
                success: true,
                message: 'Category retrieved successfully',
                data: category
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to retrieve category',
                error: error.message
            };
        }
    }

    async update(
        id: string,
        updateCategoryDto: UpdateSkillCategoryDto,
        userId: string
    ): Promise<{
        success: boolean;
        message: string;
        data?: SkillCategory;
        error?: string;
    }> {
        try {
            const categoryResult = await this.findOne(id, userId);
            if (!categoryResult.success) {
                return categoryResult;
            }

            const category = categoryResult.data!;

            // If updating name, check for conflicts within user's categories
            if (
                updateCategoryDto.name &&
                updateCategoryDto.name !== category.name
            ) {
                const existingCategory = await this.categoryModel.findOne({
                    where: { name: updateCategoryDto.name, userId }
                });

                if (existingCategory) {
                    return {
                        success: false,
                        message: 'Category update failed',
                        error: `Category with name '${updateCategoryDto.name}' already exists`
                    };
                }
            }

            await category.update(updateCategoryDto);

            return {
                success: true,
                message: 'Category updated successfully',
                data: category
            };
        } catch (error) {
            return {
                success: false,
                message: 'Category update failed',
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
            const categoryResult = await this.findOne(id, userId);
            if (!categoryResult.success) {
                return {
                    success: false,
                    message: 'Category deletion failed',
                    error: categoryResult.error
                };
            }

            await categoryResult.data!.destroy();

            return {
                success: true,
                message: 'Category deleted successfully'
            };
        } catch (error) {
            return {
                success: false,
                message: 'Category deletion failed',
                error: error.message
            };
        }
    }

    async findByName(
        name: string,
        userId: string
    ): Promise<{
        success: boolean;
        message: string;
        data?: SkillCategory | null;
        error?: string;
    }> {
        try {
            const category = await this.categoryModel.findOne({
                where: { name, userId }
            });

            return {
                success: true,
                message: category ? 'Category found' : 'Category not found',
                data: category
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to find category by name',
                error: error.message
            };
        }
    }
}
