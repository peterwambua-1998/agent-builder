import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { AttributeGroupsService } from './attribute-groups.service';
import type { CreateAttributeGroupDto } from './dto/create-attribute-group.dto';
import type { UpdateAttributeGroupDto } from './dto/update-attribute-group.dto';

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
export class AttributeGroupsController {
    constructor(
        private readonly attributeGroupsService: AttributeGroupsService
    ) {}

    @MessagePattern('crm.catalog.create_attribute_group')
    async create(
        @Payload() data: { dto: CreateAttributeGroupDto; userId: string }
    ): Promise<ApiSuccessResponse | ApiErrorResponse> {
        try {
            console.log('Creating attribute group with data:', data.dto);

            const attributeGroup = await this.attributeGroupsService.create(
                data.dto,
                data.userId
            );

            return {
                success: true,
                message: 'Attribute group created successfully',
                data: attributeGroup
            };
        } catch (error) {
            console.error('Error creating attribute group:', error);

            // Handle foreign key constraint error
            if (error.name === 'SequelizeForeignKeyConstraintError') {
                console.error('Foreign key constraint error details:', {
                    constraint: error.constraint,
                    fields: error.fields,
                    value: error.value,
                    table: error.table
                });

                if (error.constraint === 'AttributeGroups_projectId_fkey') {
                    return {
                        success: false,
                        message: `Invalid project ID. The project with ID '${data.dto.projectId}' does not exist.`,
                        error: 'Foreign Key Constraint Violation'
                    };
                }

                return {
                    success: false,
                    message:
                        'Invalid reference. Please check that all referenced entities exist.',
                    error: 'Foreign Key Constraint Violation'
                };
            }

            // Handle validation errors
            if (error.name === 'SequelizeValidationError') {
                return {
                    success: false,
                    message: 'Validation failed',
                    error:
                        error.errors?.map((e: any) => e.message).join(', ') ||
                        'Invalid data provided'
                };
            }

            return {
                success: false,
                message: 'Failed to create attribute group',
                error: error.message || 'Internal server error'
            };
        }
    }

    @MessagePattern('crm.catalog.get_all_attribute_groups')
    async findAll(
        @Payload() data: { query: { projectId?: string }; userId: string }
    ): Promise<ApiSuccessResponse | ApiErrorResponse> {
        try {
            const attributeGroups = await this.attributeGroupsService.findAll(
                data.userId,
                data.query.projectId
            );
            return {
                success: true,
                message: 'Attribute groups retrieved successfully',
                data: attributeGroups,
                count: attributeGroups.length
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to retrieve attribute groups',
                error: error.message || 'Internal server error'
            };
        }
    }

    @MessagePattern('crm.catalog.get_attribute_group_by_id')
    async findOne(
        @Payload() data: { id: string; userId: string }
    ): Promise<ApiSuccessResponse | ApiErrorResponse> {
        try {
            const attributeGroup = await this.attributeGroupsService.findOne(
                data.id
            );
            return {
                success: true,
                message: 'Attribute group found successfully',
                data: attributeGroup
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to retrieve attribute group',
                error: error.message || 'Attribute group not found'
            };
        }
    }

    @MessagePattern('crm.catalog.update_attribute_group')
    async update(
        @Payload()
        data: {
            id: string;
            updateDto: UpdateAttributeGroupDto;
            userId: string;
        }
    ): Promise<ApiSuccessResponse | ApiErrorResponse> {
        try {
            const attributeGroup = await this.attributeGroupsService.update(
                data.id,
                data.updateDto
            );
            return {
                success: true,
                message: 'Attribute group updated successfully',
                data: attributeGroup
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to update attribute group',
                error: error.message || 'Internal server error'
            };
        }
    }

    @MessagePattern('crm.catalog.delete_attribute_group')
    async remove(
        @Payload() data: { id: string; userId: string }
    ): Promise<ApiSuccessResponse | ApiErrorResponse> {
        try {
            await this.attributeGroupsService.remove(data.id);
            return {
                success: true,
                message: 'Attribute group deleted successfully',
                data: null
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to delete attribute group',
                error: error.message || 'Internal server error'
            };
        }
    }
}
