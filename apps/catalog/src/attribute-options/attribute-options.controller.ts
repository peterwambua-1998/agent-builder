import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { AttributeOptionsService } from './attribute-options.service';
import type { CreateAttributeOptionDto } from './dto/create-attribute-option.dto';
import type { UpdateAttributeOptionDto } from './dto/update-attribute-option.dto';

export interface ApiSuccessResponse<T = any> {
    success: boolean;
    message: string;
    data: T;
    count?: number;
}

export interface ApiErrorResponse {
    success: boolean;
    message: string;
    error?: string;
}

@Controller()
export class AttributeOptionsController {
    constructor(
        private readonly attributeOptionsService: AttributeOptionsService
    ) {}

    @MessagePattern('crm.catalog.create_attribute_option')
    async create(
        @Payload() data: { dto: CreateAttributeOptionDto; userId: string }
    ): Promise<ApiSuccessResponse | ApiErrorResponse> {
        try {
            const result = await this.attributeOptionsService.create(data.dto);
            return {
                success: true,
                message: 'Attribute option created successfully',
                data: result
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to create attribute option',
                error: error.message || 'Internal server error'
            };
        }
    }

    @MessagePattern('crm.catalog.get_all_attribute_options')
    async findAll(
        @Payload() data: { query: { attributeId?: string }; userId: string }
    ): Promise<ApiSuccessResponse | ApiErrorResponse> {
        try {
            const result = await this.attributeOptionsService.findAll(
                data.query.attributeId
            );
            const message = data.query.attributeId
                ? `Attribute options for attribute ${data.query.attributeId} retrieved successfully`
                : 'All attribute options retrieved successfully';

            return {
                success: true,
                message,
                data: result,
                count: result.length
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to retrieve attribute options',
                error: error.message || 'Internal server error'
            };
        }
    }

    @MessagePattern('crm.catalog.get_attribute_option_by_id')
    async findOne(
        @Payload() data: { id: string; userId: string }
    ): Promise<ApiSuccessResponse | ApiErrorResponse> {
        try {
            const result = await this.attributeOptionsService.findOne(data.id);
            return {
                success: true,
                message: 'Attribute option found successfully',
                data: result
            };
        } catch (error) {
            return {
                success: false,
                message: `Attribute option with ID ${data.id} not found`,
                error: error.message || 'Attribute option not found'
            };
        }
    }

    @MessagePattern('crm.catalog.update_attribute_option')
    async update(
        @Payload()
        data: {
            id: string;
            updateDto: UpdateAttributeOptionDto;
            userId: string;
        }
    ): Promise<ApiSuccessResponse | ApiErrorResponse> {
        try {
            const result = await this.attributeOptionsService.update(
                data.id,
                data.updateDto
            );
            return {
                success: true,
                message: 'Attribute option updated successfully',
                data: result
            };
        } catch (error) {
            return {
                success: false,
                message: `Failed to update attribute option with ID ${data.id}`,
                error: error.message || 'Internal server error'
            };
        }
    }

    @MessagePattern('crm.catalog.delete_attribute_option')
    async remove(
        @Payload() data: { id: string; userId: string }
    ): Promise<ApiSuccessResponse | ApiErrorResponse> {
        try {
            await this.attributeOptionsService.remove(data.id);
            return {
                success: true,
                message: 'Attribute option deleted successfully',
                data: null
            };
        } catch (error) {
            return {
                success: false,
                message: `Failed to delete attribute option with ID ${data.id}`,
                error: error.message || 'Internal server error'
            };
        }
    }
}
