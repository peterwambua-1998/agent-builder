import { NestFactory } from '@nestjs/core';
import {
    Injectable,
    NotFoundException,
    BadRequestException,
    ConflictException,
    Logger
} from '@nestjs/common';
import type { CreateCategoryAttributeDto } from './dto/create-category-attribute.dto';
import type { UpdateCategoryAttributeDto } from './dto/update-category-attribute.dto';
import { CategoryAttribute } from '../models/category-attribute.model';
import { Category } from '../models/category.model';
import { Attribute } from '../models/attribute.model';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class CategoryAttributesService {
    private readonly logger = new Logger(CategoryAttributesService.name);

    constructor(
        @InjectModel(CategoryAttribute)
        private categoryAttributeModel: typeof CategoryAttribute
    ) {}

    async create(
        createCategoryAttributeDto: CreateCategoryAttributeDto
    ): Promise<CategoryAttribute> {
        try {
            const { categoryId, attributeId } = createCategoryAttributeDto;

            if (!categoryId || !attributeId) {
                throw new BadRequestException(
                    'Both categoryId and attributeId are required'
                );
            }

            // Verify that the category exists
            const category = await Category.findByPk(categoryId);
            if (!category) {
                throw new BadRequestException(
                    `Category with ID '${categoryId}' not found`
                );
            }

            // Verify that the attribute exists
            const attribute = await Attribute.findByPk(attributeId);
            if (!attribute) {
                throw new BadRequestException(
                    `Attribute with ID '${attributeId}' not found`
                );
            }

            // Check if the relationship already exists
            const existingRelationship =
                await this.categoryAttributeModel.findOne({
                    where: { categoryId, attributeId }
                });

            if (existingRelationship) {
                throw new ConflictException(
                    `Relationship between category '${category.categoryName}' and attribute '${attribute.attributeName}' already exists`
                );
            }

            const categoryAttribute = await this.categoryAttributeModel.create({
                ...createCategoryAttributeDto
            });

            // Fetch the created relationship with related data
            const createdRelationship =
                await this.categoryAttributeModel.findByPk(
                    categoryAttribute.id,
                    {
                        include: [Category, Attribute]
                    }
                );

            this.logger.log(
                `Category attribute relationship created: Category '${category.categoryName}' linked to Attribute '${attribute.attributeName}' (ID: ${categoryAttribute.id})`
            );

            return createdRelationship!;
        } catch (error) {
            this.logger.error(
                `Failed to create category attribute relationship: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    async findAll(
        categoryId?: string,
        attributeId?: string
    ): Promise<CategoryAttribute[]> {
        try {
            const where: any = {};
            const filters: string[] = [];

            if (categoryId) {
                where.categoryId = categoryId;
                filters.push(`categoryId: ${categoryId}`);
            }
            if (attributeId) {
                where.attributeId = attributeId;
                filters.push(`attributeId: ${attributeId}`);
            }

            const relationships = await this.categoryAttributeModel.findAll({
                where,
                include: [
                    {
                        model: Category,
                        attributes: ['id', 'name', 'description']
                    },
                    {
                        model: Attribute,
                        attributes: ['id', 'name', 'type', 'required']
                    }
                ],
                order: [
                    [Category, 'name', 'ASC'],
                    [Attribute, 'name', 'ASC']
                ]
            });

            const filterMessage =
                filters.length > 0
                    ? ` with filters: ${filters.join(', ')}`
                    : '';
            this.logger.log(
                `Found ${relationships.length} category attribute relationships${filterMessage}`
            );

            return relationships;
        } catch (error) {
            this.logger.error(
                `Failed to fetch category attribute relationships: ${error.message}`,
                error.stack
            );
            throw new BadRequestException(
                'Failed to retrieve category attribute relationships. Please check your query parameters.'
            );
        }
    }

    async findOne(id: string): Promise<CategoryAttribute> {
        try {
            if (!id) {
                throw new BadRequestException(
                    'Category attribute relationship ID is required'
                );
            }

            const categoryAttribute =
                await this.categoryAttributeModel.findByPk(id, {
                    include: [
                        {
                            model: Category,
                            attributes: ['id', 'name', 'description']
                        },
                        {
                            model: Attribute,
                            attributes: [
                                'id',
                                'name',
                                'type',
                                'required',
                                'description'
                            ]
                        }
                    ]
                });

            if (!categoryAttribute) {
                throw new NotFoundException(
                    `Category attribute relationship with ID '${id}' not found`
                );
            }

            this.logger.log(
                `Retrieved category attribute relationship: ${categoryAttribute.category?.categoryName} - ${categoryAttribute.attribute?.attributeName} (ID: ${id})`
            );

            return categoryAttribute;
        } catch (error) {
            if (
                error instanceof NotFoundException ||
                error instanceof BadRequestException
            ) {
                throw error;
            }
            this.logger.error(
                `Failed to fetch category attribute relationship ${id}: ${error.message}`,
                error.stack
            );
            throw new BadRequestException(
                `Failed to retrieve category attribute relationship with ID '${id}'`
            );
        }
    }

    async update(
        id: string,
        updateCategoryAttributeDto: UpdateCategoryAttributeDto
    ): Promise<CategoryAttribute> {
        try {
            if (!id) {
                throw new BadRequestException(
                    'Category attribute relationship ID is required'
                );
            }

            const categoryAttribute = await this.findOne(id);
            const { categoryId, attributeId } = updateCategoryAttributeDto;

            // If updating categoryId or attributeId, validate the new references
            if (categoryId && categoryId !== categoryAttribute.categoryId) {
                const category = await Category.findByPk(categoryId);
                if (!category) {
                    throw new BadRequestException(
                        `Category with ID '${categoryId}' not found`
                    );
                }

                // Check if new relationship would be duplicate
                const existingRelationship =
                    await this.categoryAttributeModel.findOne({
                        where: {
                            categoryId,
                            attributeId:
                                attributeId || categoryAttribute.attributeId
                        }
                    });

                if (existingRelationship && existingRelationship.id !== id) {
                    throw new ConflictException(
                        `Relationship between category '${category.categoryName}' and the specified attribute already exists`
                    );
                }
            }

            if (attributeId && attributeId !== categoryAttribute.attributeId) {
                const attribute = await Attribute.findByPk(attributeId);
                if (!attribute) {
                    throw new BadRequestException(
                        `Attribute with ID '${attributeId}' not found`
                    );
                }

                // Check if new relationship would be duplicate
                const existingRelationship =
                    await this.categoryAttributeModel.findOne({
                        where: {
                            categoryId:
                                categoryId || categoryAttribute.categoryId,
                            attributeId
                        }
                    });

                if (existingRelationship && existingRelationship.id !== id) {
                    throw new ConflictException(
                        `Relationship between the specified category and attribute '${attribute.attributeName}' already exists`
                    );
                }
            }

            await categoryAttribute.update(updateCategoryAttributeDto);
            const updatedRelationship = await this.findOne(id);

            this.logger.log(
                `Category attribute relationship updated: ${updatedRelationship.category?.categoryName} - ${updatedRelationship.attribute?.attributeName} (ID: ${id})`
            );

            return updatedRelationship;
        } catch (error) {
            if (
                error instanceof NotFoundException ||
                error instanceof BadRequestException ||
                error instanceof ConflictException
            ) {
                throw error;
            }
            this.logger.error(
                `Failed to update category attribute relationship ${id}: ${error.message}`,
                error.stack
            );
            throw new BadRequestException(
                `Failed to update category attribute relationship with ID '${id}'`
            );
        }
    }

    async remove(id: string): Promise<{ message: string }> {
        try {
            if (!id) {
                throw new BadRequestException(
                    'Category attribute relationship ID is required'
                );
            }

            const categoryAttribute = await this.findOne(id);
            const categoryName =
                categoryAttribute.category?.categoryName || 'Unknown Category';
            const attributeName =
                categoryAttribute.attribute?.attributeName ||
                'Unknown Attribute';

            await categoryAttribute.destroy();

            this.logger.log(
                `Category attribute relationship deleted: ${categoryName} - ${attributeName} (ID: ${id})`
            );

            return {
                message: `Relationship between category '${categoryName}' and attribute '${attributeName}' has been successfully removed`
            };
        } catch (error) {
            if (
                error instanceof NotFoundException ||
                error instanceof BadRequestException
            ) {
                throw error;
            }
            this.logger.error(
                `Failed to delete category attribute relationship ${id}: ${error.message}`,
                error.stack
            );
            throw new BadRequestException(
                `Failed to delete category attribute relationship with ID '${id}'`
            );
        }
    }

    async findByCategory(categoryId: string): Promise<CategoryAttribute[]> {
        try {
            if (!categoryId) {
                throw new BadRequestException('Category ID is required');
            }

            // Verify category exists
            const category = await Category.findByPk(categoryId);
            if (!category) {
                throw new NotFoundException(
                    `Category with ID '${categoryId}' not found`
                );
            }

            const relationships = await this.categoryAttributeModel.findAll({
                where: { categoryId },
                include: [
                    {
                        model: Attribute,
                        attributes: [
                            'id',
                            'name',
                            'type',
                            'required',
                            'description'
                        ]
                    }
                ],
                order: [[Attribute, 'name', 'ASC']]
            });

            this.logger.log(
                `Found ${relationships.length} attributes for category '${category.categoryName}'`
            );
            return relationships;
        } catch (error) {
            if (
                error instanceof NotFoundException ||
                error instanceof BadRequestException
            ) {
                throw error;
            }
            this.logger.error(
                `Failed to fetch attributes for category ${categoryId}: ${error.message}`,
                error.stack
            );
            throw new BadRequestException(
                `Failed to retrieve attributes for category with ID '${categoryId}'`
            );
        }
    }

    async findByAttribute(attributeId: string): Promise<CategoryAttribute[]> {
        try {
            if (!attributeId) {
                throw new BadRequestException('Attribute ID is required');
            }

            // Verify attribute exists
            const attribute = await Attribute.findByPk(attributeId);
            if (!attribute) {
                throw new NotFoundException(
                    `Attribute with ID '${attributeId}' not found`
                );
            }

            const relationships = await this.categoryAttributeModel.findAll({
                where: { attributeId },
                include: [
                    {
                        model: Category,
                        attributes: ['id', 'name', 'description']
                    }
                ],
                order: [[Category, 'name', 'ASC']]
            });

            this.logger.log(
                `Found ${relationships.length} categories using attribute '${attribute.attributeName}'`
            );
            return relationships;
        } catch (error) {
            if (
                error instanceof NotFoundException ||
                error instanceof BadRequestException
            ) {
                throw error;
            }
            this.logger.error(
                `Failed to fetch categories for attribute ${attributeId}: ${error.message}`,
                error.stack
            );
            throw new BadRequestException(
                `Failed to retrieve categories for attribute with ID '${attributeId}'`
            );
        }
    }
}
