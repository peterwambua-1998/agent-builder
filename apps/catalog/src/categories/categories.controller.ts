import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { CategoriesService } from './categories.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

interface ApiSuccessResponse<T = any> {
    success: boolean;
    message: string;
    data: T;
    count?: number;
}

interface ApiErrorResponse {
    success: boolean;
    message: string;
    error?: string;
}

@Controller()
export class CategoriesController {
    constructor(private readonly categoriesService: CategoriesService) {}

    @MessagePattern('crm.catalog.create_category')
    async create(
        @Payload() createCategoryDto: any
    ): Promise<ApiSuccessResponse | ApiErrorResponse> {
        try {
            console.log(createCategoryDto);

            const result = await this.categoriesService.create(
                createCategoryDto.dto
            );
            return {
                success: true,
                message: 'Category created successfully',
                data: result
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to create category',
                error: error.message || 'Internal server error'
            };
        }
    }

    @MessagePattern('crm.catalog.get_all_categories')
    async findAll(
        @Payload()
        data: {
            query: { projectId?: string; parentId?: string; level?: number };
            userId: string;
        }
    ): Promise<ApiSuccessResponse | ApiErrorResponse> {
        try {
            const query = data.query || {};
            const result = await this.categoriesService.findAll(
                data.userId,
                query.projectId,
                query.parentId,
                query.level
            );
            return {
                success: true,
                message: `Found ${result.length} categories`,
                data: result,
                count: result.length
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to retrieve categories',
                error: error.message || 'Internal server error'
            };
        }
    }

    @MessagePattern('crm.catalog.get_category_tree')
    async getCategoryTree(
        @Payload() data: { query: { projectId: string }; userId: string }
    ): Promise<ApiSuccessResponse | ApiErrorResponse> {
        try {
            const query = data.query || {};
            const result = await this.categoriesService.getCategoryTree(
                query.projectId,
                data.userId
            );
            return {
                success: true,
                message: `Retrieved category tree with ${result.length} root categories`,
                data: result,
                count: result.length
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to retrieve category tree',
                error: error.message || 'Internal server error'
            };
        }
    }

    @MessagePattern('crm.catalog.get_category_by_id')
    async findOne(
        @Payload() data: { id: string; userId: string }
    ): Promise<ApiSuccessResponse | ApiErrorResponse> {
        try {
            console.log('peter');

            const result = await this.categoriesService.findOne(
                data.id,
                data.userId
            );
            return {
                success: true,
                message: 'Category retrieved successfully',
                data: result
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to retrieve category',
                error: error.message || 'Category not found'
            };
        }
    }

    @MessagePattern('crm.catalog.update_category')
    async update(
        @Payload()
        data: {
            id: string;
            updateDto: UpdateCategoryDto;
        }
    ): Promise<ApiSuccessResponse | ApiErrorResponse> {
        try {
            console.log('catrgory controller', data.updateDto);

            const result = await this.categoriesService.update(
                data.id,
                data.updateDto
            );
            return {
                success: true,
                message: 'Category updated successfully',
                data: result
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to update category',
                error: error.message || 'Internal server error'
            };
        }
    }

    @MessagePattern('crm.catalog.delete_category')
    async remove(
        @Payload() data: { id: string; userId: string }
    ): Promise<ApiSuccessResponse | ApiErrorResponse> {
        try {
            const result = await this.categoriesService.remove(
                data.id,
                data.userId
            );
            return {
                success: true,
                message: result.message || 'Category deleted successfully',
                data: null
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to delete category',
                error: error.message || 'Internal server error'
            };
        }
    }
}
