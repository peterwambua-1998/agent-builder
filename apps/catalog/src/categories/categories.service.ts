import {
    Injectable,
    NotFoundException,
    BadRequestException,
    ConflictException,
    Logger,
    InternalServerErrorException,
    Inject
} from '@nestjs/common';
import type { CreateCategoryDto } from './dto/create-category.dto';
import type { UpdateCategoryDto } from './dto/update-category.dto';
import { Category } from '../models/category.model';
import { CategoryAttribute } from '../models/category-attribute.model';
import { Product } from '../models/product.model';
import { Op } from 'sequelize';
import { InjectModel } from '@nestjs/sequelize';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class CategoriesService {
    private readonly logger = new Logger(CategoriesService.name);

    constructor(
        @InjectModel(Category)
        private categoryModel: typeof Category,
        @Inject('PROJECT_SERVICE')
        private projectClient: ClientProxy
    ) {}

    private async ensureProjectExists(userId: string, projectId: string) {
        let project = await firstValueFrom(
            this.projectClient.send('project.getById', {
                id: projectId,
                userId
            })
        );

        if (!project) {
            throw new NotFoundException('Project was not found');
        }

        return project;
    }
    // Helper method to safely serialize Sequelize models
    private serializeCategory(category: any): any {
        if (!category) return null;

        // If it's already a plain object, return as is
        if (typeof category.toJSON !== 'function') {
            return category;
        }

        const serialized = JSON.parse(JSON.stringify(category.toJSON()));

        // Map categoryName to name for frontend compatibility
        // if (serialized.categoryName) {
        //   serialized.name = serialized.categoryName;
        // }

        // // Recursively map child categories
        // if (serialized.children && Array.isArray(serialized.children)) {
        //   serialized.childCategories = serialized.children.map((child) =>
        //     this.serializeCategory(child),
        //   );
        //   delete serialized.children;
        // }

        console.log(serialized);

        return serialized;
    }

    private serializeCategories(categories: any[]): any[] {
        return categories.map((category) => this.serializeCategory(category));
    }

    async create(createCategoryDto: CreateCategoryDto): Promise<any> {
        this.logger.log(`Creating category: ${createCategoryDto.categoryName}`);

        try {
            if (!createCategoryDto.projectId) {
                throw new BadRequestException('Project Id is not included.');
            }

            // validate projectId
            await this.ensureProjectExists(
                createCategoryDto.userId,
                createCategoryDto.projectId
            );

            // Validate parent category exists if parentId is provided
            if (createCategoryDto.parentId) {
                const parentCategory = await this.categoryModel.findByPk(
                    createCategoryDto.parentId
                );
                if (!parentCategory) {
                    this.logger.warn(
                        `Parent category not found: ${createCategoryDto.parentId}`
                    );
                    throw new BadRequestException(
                        `Parent category with ID ${createCategoryDto.parentId} not found`
                    );
                }
                this.logger.log(
                    `Parent category validated: ${parentCategory.categoryName}`
                );
            }

            // Check for duplicate category names within the same parent/project
            const existingCategory = await this.categoryModel.findOne({
                where: {
                    categoryName: createCategoryDto.categoryName,
                    parentId: createCategoryDto.parentId || null,
                    projectId: createCategoryDto.projectId,
                    userId: createCategoryDto.userId
                }
            });

            if (existingCategory) {
                this.logger.warn(
                    `Duplicate category name found: ${createCategoryDto.categoryName}`
                );
                throw new ConflictException(
                    `Category with name '${createCategoryDto.categoryName}' already exists in this ${createCategoryDto.parentId ? 'parent category' : 'project'}`
                );
            }

            const category = await this.categoryModel.create({
                ...createCategoryDto
            });
            this.logger.log(
                `Category created successfully: ${category.categoryName} (ID: ${category.id})`
            );

            return this.serializeCategory(category);
        } catch (error) {
            // Re-throw known exceptions to preserve their type and message
            if (
                error instanceof BadRequestException ||
                error instanceof ConflictException
            ) {
                throw error;
            }

            this.logger.error(
                `Failed to create category: ${error.message}`,
                error.stack
            );
            throw new InternalServerErrorException(
                'An unexpected error occurred while creating the category'
            );
        }
    }

    async findAll(
        userId: string,
        projectId?: string,
        parentId?: string,
        level?: number
    ): Promise<any[]> {
        this.logger.log(
            `Finding categories with filters - projectId: ${projectId}, parentId: ${parentId}, level: ${level}`
        );

        try {
            if (!projectId) {
                throw new BadRequestException('Project Id is not included.');
            }
            // validate projectId
            await this.ensureProjectExists(userId, projectId);

            const where: {
                parentId: string | null;
                userId: string;
                projectId?: string;
            } = { parentId: null, userId };
            if (projectId) where.projectId = projectId;

            const categories = await this.categoryModel.findAll({
                where,
                include: [
                    {
                        model: CategoryAttribute,
                        include: ['attribute']
                    },
                    {
                        model: Category,
                        as: 'children',
                        include: [
                            {
                                model: Category,
                                as: 'children',
                                include: [
                                    {
                                        model: Category,
                                        as: 'children'
                                    }
                                ]
                            }
                        ]
                    },
                    {
                        model: Product
                    }
                ],
                order: [['categoryName', 'ASC']]
            });

            this.logger.log(
                `Found ${categories.length} categories with applied filters`
            );

            return this.serializeCategories(categories);
        } catch (error) {
            this.logger.error(
                `Failed to fetch categories: ${error.message}`,
                error.stack
            );
            throw new BadRequestException(
                'Failed to retrieve categories. Please check your query parameters.'
            );
        }
    }

    async getCategoryTree(projectId: string, userId: string): Promise<any[]> {
        this.logger.log(
            `Retrieving category tree${projectId ? ` for project: ${projectId}` : ''}`
        );

        try {
            const where: {
                parentId: string | null;
                userId: string;
                projectId?: string;
            } = { parentId: null, userId };
            if (projectId) where.projectId = projectId;

            const categoryTree = await this.categoryModel.findAll({
                where,
                include: [
                    {
                        model: Category,
                        as: 'children',
                        include: [
                            {
                                model: Category,
                                as: 'children',
                                include: [
                                    {
                                        model: Category,
                                        as: 'children'
                                    }
                                ]
                            }
                        ]
                    }
                ],
                order: [['categoryName', 'ASC']]
            });

            this.logger.log(
                `Retrieved category tree with ${categoryTree.length} root categories`
            );

            return this.serializeCategories(categoryTree);
        } catch (error) {
            this.logger.error(
                `Failed to fetch category tree: ${error.message}`,
                error.stack
            );
            throw new BadRequestException(
                'Failed to retrieve category tree structure.'
            );
        }
    }

    async findOne(id: string, userId: string): Promise<any> {
        this.logger.log(`Finding category with ID: ${id}`);

        try {
            if (!id || id.trim() === '') {
                throw new BadRequestException(
                    'Category ID is required and cannot be empty'
                );
            }

            const category = await this.categoryModel.findOne({
                where: {
                    id,
                    userId
                },
                include: [
                    {
                        model: CategoryAttribute,
                        include: ['attribute']
                    },
                    {
                        model: Category,
                        as: 'children'
                    },
                    {
                        model: Category,
                        as: 'parent'
                    },
                    {
                        model: Product
                    }
                ]
            });

            if (!category) {
                this.logger.warn(`Category not found with ID: ${id}`);
                throw new NotFoundException(
                    `Category with ID '${id}' not found`
                );
            }

            this.logger.log(
                `Retrieved category: ${category.categoryName} (ID: ${id})`
            );

            return this.serializeCategory(category);
        } catch (error) {
            if (
                error instanceof NotFoundException ||
                error instanceof BadRequestException
            ) {
                throw error;
            }
            this.logger.error(
                `Failed to fetch category ${id}: ${error.message}`,
                error.stack
            );
            throw new InternalServerErrorException(
                `An unexpected error occurred while retrieving category with ID '${id}'`
            );
        }
    }

    async update(
        id: string,
        updateCategoryDto: UpdateCategoryDto
    ): Promise<any> {
        console.log(updateCategoryDto);
        try {
            if (!id || id.trim() === '') {
                throw new BadRequestException(
                    'Category ID is required and cannot be empty'
                );
            }

            if (!updateCategoryDto.userId) {
                throw new BadRequestException(
                    'User ID is required and cannot be empty'
                );
            }

            const category = await this.categoryModel.findByPk(id);
            if (!category) {
                this.logger.warn(`Category not found for update: ${id}`);
                throw new NotFoundException(
                    `Category with ID '${id}' not found`
                );
            }

            // Validate parent category if parentId is being updated

            if (
                updateCategoryDto.parentId &&
                updateCategoryDto.parentId !== category.parentId
            ) {
                if (updateCategoryDto.parentId === id) {
                    this.logger.warn(
                        `Attempted to set category as its own parent: ${id}`
                    );
                    throw new BadRequestException(
                        'Category cannot be its own parent'
                    );
                }

                const parentCategory = await this.categoryModel.findByPk(
                    updateCategoryDto.parentId
                );
                if (!parentCategory) {
                    this.logger.warn(
                        `Parent category not found for update: ${updateCategoryDto.parentId}`
                    );
                    throw new BadRequestException(
                        `Parent category with ID ${updateCategoryDto.parentId} not found`
                    );
                }

                // Check for circular reference
                const isCircular = await this.checkCircularReference(
                    id,
                    updateCategoryDto.parentId
                );
                if (isCircular) {
                    this.logger.warn(
                        `Circular reference detected for category: ${id} -> ${updateCategoryDto.parentId}`
                    );
                    throw new BadRequestException(
                        'Cannot create circular reference in category hierarchy'
                    );
                }
            }

            // Check for duplicate names if name is being updated
            if (
                updateCategoryDto.categoryName &&
                updateCategoryDto.categoryName !== category.categoryName
            ) {
                const existingCategory = await this.categoryModel.findOne({
                    where: {
                        categoryName: updateCategoryDto.categoryName,
                        parentId:
                            updateCategoryDto.parentId || category.parentId,
                        projectId: category.projectId,
                        id: { [Op.ne]: id }
                    }
                });

                if (existingCategory) {
                    this.logger.warn(
                        `Duplicate category name found during update: ${updateCategoryDto.categoryName}`
                    );
                    throw new ConflictException(
                        `Category with name '${updateCategoryDto.categoryName}' already exists in this location`
                    );
                }
            }

            await category.update(updateCategoryDto);
            const updatedCategory = await this.findOne(
                id,
                updateCategoryDto.userId
            );

            this.logger.log(
                `Category updated successfully: ${updatedCategory.categoryName} (ID: ${id})`
            );
            return updatedCategory;
        } catch (error) {
            if (
                error instanceof NotFoundException ||
                error instanceof BadRequestException ||
                error instanceof ConflictException
            ) {
                throw error;
            }
            this.logger.error(
                `Failed to update category ${id}: ${error.message}`,
                error.stack
            );
            throw new InternalServerErrorException(
                `An unexpected error occurred while updating category with ID '${id}'`
            );
        }
    }

    async remove(id: string, userId: string): Promise<{ message: string }> {
        this.logger.log(`Attempting to delete category with ID: ${id}`);

        try {
            if (!id || id.trim() === '') {
                throw new BadRequestException(
                    'Category ID is required and cannot be empty'
                );
            }

            const category = await this.findOne(id, userId);

            // Check if category has child categories
            const childCategories = await this.categoryModel.findAll({
                where: { parentId: id }
            });

            if (childCategories.length > 0) {
                this.logger.warn(
                    `Cannot delete category with children: ${id} (${childCategories.length} children)`
                );
                throw new BadRequestException(
                    `Cannot delete category '${category.categoryName}' because it has ${childCategories.length} child categories. Please delete or move child categories first.`
                );
            }

            // Check if category has associated products
            const associatedProducts = await this.categoryModel.findByPk(id, {
                include: [{ model: Product }]
            });

            if (
                associatedProducts?.products &&
                associatedProducts.products.length > 0
            ) {
                this.logger.warn(
                    `Cannot delete category with products: ${id} (${associatedProducts.products.length} products)`
                );
                throw new BadRequestException(
                    `Cannot delete category '${category.categoryName}' because it has ${associatedProducts.products.length} associated products. Please move or delete products first.`
                );
            }

            await this.categoryModel.destroy({ where: { id } });

            const successMessage = `Category '${category.categoryName}' has been successfully deleted`;
            this.logger.log(
                `Category deleted successfully: ${category.categoryName} (ID: ${id})`
            );

            return { message: successMessage };
        } catch (error) {
            if (
                error instanceof NotFoundException ||
                error instanceof BadRequestException
            ) {
                throw error;
            }
            this.logger.error(
                `Failed to delete category ${id}: ${error.message}`,
                error.stack
            );
            throw new InternalServerErrorException(
                `An unexpected error occurred while deleting category with ID '${id}'`
            );
        }
    }

    private async checkCircularReference(
        categoryId: string,
        parentId: string
    ): Promise<boolean> {
        this.logger.log(
            `Checking circular reference for category ${categoryId} with parent ${parentId}`
        );

        let currentParentId: string | null = parentId;
        const visited = new Set<string>();
        const maxDepth = 100; // Prevent infinite loops

        let depth = 0;
        while (currentParentId && depth < maxDepth) {
            if (visited.has(currentParentId)) {
                this.logger.warn(
                    `Circular reference detected in existing hierarchy at: ${currentParentId}`
                );
                return true;
            }

            if (currentParentId === categoryId) {
                this.logger.warn(
                    `Direct circular reference detected: ${categoryId} -> ${parentId}`
                );
                return true;
            }

            visited.add(currentParentId);

            try {
                const parent =
                    await this.categoryModel.findByPk(currentParentId);
                currentParentId = parent?.parentId || null;
                depth++;
            } catch (error) {
                this.logger.error(
                    `Error checking parent category ${currentParentId}: ${error.message}`
                );
                // If we can't check the parent, assume no circular reference
                return false;
            }
        }

        if (depth >= maxDepth) {
            this.logger.warn(
                `Maximum depth reached while checking circular reference, assuming circular: ${categoryId} -> ${parentId}`
            );
            return true;
        }

        return false;
    }
}
