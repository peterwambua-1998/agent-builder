import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { AttributesService } from './attributes.service';
import type { CreateAttributeDto } from './dto/create-attribute.dto';
import type { UpdateAttributeDto } from './dto/update-attribute.dto';

// Response interfaces for better type safety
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
export class AttributesController {
    constructor(private readonly attributesService: AttributesService) {}

    @MessagePattern('crm.catalog.create_attribute')
    async create(
        @Payload() data: { dto: CreateAttributeDto; userId: string }
    ): Promise<ApiSuccessResponse | ApiErrorResponse> {
        try {
            const attribute = await this.attributesService.create(
                data.dto,
                data.userId
            );
            return {
                success: true,
                message: 'Attribute created successfully',
                data: attribute
            };
        } catch (error) {
            // Handle foreign key constraint error specifically
            if (error.name === 'SequelizeForeignKeyConstraintError') {
                if (error.constraint === 'Attributes_groupId_fkey') {
                    return {
                        success: false,
                        message:
                            'Invalid group ID. The specified attribute group does not exist.',
                        error: 'Foreign Key Constraint Violation'
                    };
                }
                if (error.constraint === 'Attributes_projectId_fkey') {
                    return {
                        success: false,
                        message:
                            'Invalid project ID. The specified project does not exist.',
                        error: 'Foreign Key Constraint Violation'
                    };
                }
            }

            // Handle validation errors
            if (error.name === 'SequelizeValidationError') {
                return {
                    success: false,
                    message: 'Validation failed',
                    error:
                        error.errors?.map((e) => e.message).join(', ') ||
                        'Invalid data provided'
                };
            }

            // Generic error handling
            return {
                success: false,
                message: 'Failed to create attribute',
                error: error.message || 'Internal server error'
            };
        }
    }

    @MessagePattern('crm.catalog.get_all_attributes')
    async findAll(
        @Payload()
        data: {
            query: { projectId: string; groupId?: string };
            userId: string;
        }
    ): Promise<ApiSuccessResponse | ApiErrorResponse> {
        try {
            const attributes = await this.attributesService.findAll(
                data.query.projectId,
                data.userId,
                data.query.groupId
            );
            return {
                success: true,
                message: `Found ${attributes.length} attribute(s)`,
                data: attributes,
                count: attributes.length
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to retrieve attributes',
                error: error.message || 'Internal server error'
            };
        }
    }

    @MessagePattern('crm.catalog.get_attribute_by_id')
    async findOne(
        @Payload() data: { id: string; userId: string }
    ): Promise<ApiSuccessResponse | ApiErrorResponse> {
        try {
            const attribute = await this.attributesService.findOne(data.id);
            return {
                success: true,
                message: 'Attribute retrieved successfully',
                data: attribute
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to retrieve attribute',
                error: error.message || 'Attribute not found'
            };
        }
    }

    @MessagePattern('crm.catalog.update_attribute')
    async update(
        @Payload()
        data: {
            id: string;
            updateDto: UpdateAttributeDto;
            userId: string;
        }
    ): Promise<ApiSuccessResponse | ApiErrorResponse> {
        try {
            const attribute = await this.attributesService.update(
                data.id,
                data.updateDto
            );
            return {
                success: true,
                message: 'Attribute updated successfully',
                data: attribute
            };
        } catch (error) {
            // Handle foreign key constraint error
            if (error.name === 'SequelizeForeignKeyConstraintError') {
                return {
                    success: false,
                    message:
                        'Invalid reference ID. Please check that all referenced entities exist.',
                    error: 'Foreign Key Constraint Violation'
                };
            }

            // Handle validation errors
            if (error.name === 'SequelizeValidationError') {
                return {
                    success: false,
                    message: 'Validation failed',
                    error:
                        error.errors?.map((e) => e.message).join(', ') ||
                        'Invalid data provided'
                };
            }

            return {
                success: false,
                message: 'Failed to update attribute',
                error: error.message || 'Internal server error'
            };
        }
    }

    @MessagePattern('crm.catalog.delete_attribute')
    async remove(
        @Payload() data: { id: string; userId: string }
    ): Promise<ApiSuccessResponse | ApiErrorResponse> {
        try {
            await this.attributesService.remove(data.id);
            return {
                success: true,
                message: 'Attribute deleted successfully',
                data: null
            };
        } catch (error) {
            // Handle foreign key constraint error (if other tables reference this attribute)
            if (error.name === 'SequelizeForeignKeyConstraintError') {
                return {
                    success: false,
                    message:
                        'Cannot delete attribute. It is being referenced by other records.',
                    error: 'Foreign Key Constraint Violation'
                };
            }

            return {
                success: false,
                message: 'Failed to delete attribute',
                error: error.message || 'Internal server error'
            };
        }
    }
}
