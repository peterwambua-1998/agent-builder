import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { CategoryAttributesService } from './category-attributes.service';
import type { CreateCategoryAttributeDto } from './dto/create-category-attribute.dto';
import type { UpdateCategoryAttributeDto } from './dto/update-category-attribute.dto';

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
export class CategoryAttributesController {
    constructor(
        private readonly categoryAttributesService: CategoryAttributesService
    ) {}

    @MessagePattern('crm.catalog.create_category_attribute')
    async create(
        @Payload() createCategoryAttributeDto: CreateCategoryAttributeDto
    ): Promise<ApiSuccessResponse | ApiErrorResponse> {
        try {
            const result = await this.categoryAttributesService.create(
                createCategoryAttributeDto
            );
            return {
                success: true,
                message: 'Category attribute relationship created successfully',
                data: result
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to create category attribute relationship',
                error: error.message || 'Internal server error'
            };
        }
    }

    @MessagePattern('crm.catalog.get_all_category_attributes')
    async findAll(
        @Payload() query: { categoryId?: string; attributeId?: string }
    ): Promise<ApiSuccessResponse | ApiErrorResponse> {
        try {
            const result = await this.categoryAttributesService.findAll(
                query.categoryId,
                query.attributeId
            );
            return {
                success: true,
                message: `Found ${result.length} category attribute relationship(s)`,
                data: result,
                count: result.length
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to retrieve category attribute relationships',
                error: error.message || 'Internal server error'
            };
        }
    }

    @MessagePattern('crm.catalog.get_category_attribute_by_id')
    async findOne(
        @Payload() id: string
    ): Promise<ApiSuccessResponse | ApiErrorResponse> {
        try {
            const result = await this.categoryAttributesService.findOne(id);
            return {
                success: true,
                message:
                    'Category attribute relationship retrieved successfully',
                data: result
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to retrieve category attribute relationship',
                error:
                    error.message || 'Category attribute relationship not found'
            };
        }
    }

    @MessagePattern('crm.catalog.update_category_attribute')
    async update(
        @Payload()
        data: {
            id: string;
            updateCategoryAttributeDto: UpdateCategoryAttributeDto;
        }
    ): Promise<ApiSuccessResponse | ApiErrorResponse> {
        try {
            const result = await this.categoryAttributesService.update(
                data.id,
                data.updateCategoryAttributeDto
            );
            return {
                success: true,
                message: 'Category attribute relationship updated successfully',
                data: result
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to update category attribute relationship',
                error: error.message || 'Internal server error'
            };
        }
    }

    @MessagePattern('crm.catalog.delete_category_attribute')
    async remove(
        @Payload() id: string
    ): Promise<ApiSuccessResponse | ApiErrorResponse> {
        try {
            const result = await this.categoryAttributesService.remove(id);
            return {
                success: true,
                message: 'Category attribute relationship deleted successfully',
                data: result || null
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to delete category attribute relationship',
                error: error.message || 'Internal server error'
            };
        }
    }
}
