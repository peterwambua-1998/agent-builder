import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { DesignationsService } from './designation.service';
import {
    CreateDesignationDto,
    UpdateDesignationDto
} from './dto/desgnation.dto';
import { DesignationStatus } from './models/designation.model';

@Controller()
export class DesignationsController {
    constructor(private readonly designationsService: DesignationsService) {}

    @MessagePattern('designations.create')
    async create(@Payload() payload: CreateDesignationDto) {
        try {
            console.log('👉 Received payload in designations.create:', payload);

            const result =
                await this.designationsService.createDesignation(payload);
            console.log('✅ Designation created result:', result);

            return {
                success: true,
                data: result,
                message: 'Designation created successfully!'
            };
        } catch (error) {
            console.error('❌ Error in designations.create:', error);
            return {
                success: false,
                message: error.message || 'Failed to create designation',
                statusCode: error.status || 500
            };
        }
    }

    @MessagePattern('designations.findAll')
    async findAll(@Payload() payload: { userId: string }) {
        try {
            if (!payload?.userId) {
                return {
                    success: false,
                    message: 'User ID is required',
                    statusCode: 400
                };
            }

            const designations =
                await this.designationsService.findAllDesignations(
                    payload.userId
                );

            return {
                success: true,
                data: designations
            };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to fetch designations',
                statusCode: error.status || 500
            };
        }
    }

    @MessagePattern('designations.findOne')
    async findOne(@Payload() payload: { id: string; userId?: string }) {
        try {
            const designation =
                await this.designationsService.findDesignationById(
                    payload.id,
                    payload.userId
                );
            return { success: true, data: designation };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to find designation',
                statusCode: error.status || 500
            };
        }
    }

    @MessagePattern('designations.update')
    async update(
        @Payload()
        payload: {
            id: string;
            userId?: string;
            data: UpdateDesignationDto;
        }
    ) {
        try {
            const result = await this.designationsService.updateDesignation(
                payload.id,
                payload.userId,
                payload.data
            );
            return {
                success: true,
                data: result,
                message: 'Designation updated successfully!'
            };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to update designation',
                statusCode: error.status || 500
            };
        }
    }

    @MessagePattern('designations.delete')
    async delete(@Payload() payload: { id: string; userId?: string }) {
        try {
            const result = await this.designationsService.deleteDesignation(
                payload.id,
                payload.userId
            );
            return {
                success: true,
                data: result,
                message: 'Designation deleted successfully!'
            };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to delete designation',
                statusCode: error.status || 500
            };
        }
    }

    @MessagePattern('designations.getMembers')
    async getMembers(@Payload() payload: { id: string; userId?: string }) {
        try {
            const result = await this.designationsService.getDesignationMembers(
                payload.id,
                payload.userId
            );
            return { success: true, data: result };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to get designation members',
                statusCode: error.status || 500
            };
        }
    }

    @MessagePattern('designations.findByStatus')
    async findByStatus(@Payload() payload: { userId: string; status: string }) {
        try {
            const designations =
                await this.designationsService.findAllDesignations(
                    payload.userId
                );
            const filteredDesignations = designations.filter(
                (d) => d.status === payload.status
            );
            return { success: true, data: filteredDesignations };
        } catch (error) {
            return {
                success: false,
                message:
                    error.message || 'Failed to find designations by status',
                statusCode: error.status || 500
            };
        }
    }

    @MessagePattern('designations.toggleStatus')
    async toggleStatus(@Payload() payload: { id: string; userId?: string }) {
        try {
            const designation =
                await this.designationsService.findDesignationById(
                    payload.id,
                    payload.userId
                );
            const newStatus =
                designation.status === DesignationStatus.ACTIVE
                    ? DesignationStatus.INACTIVE
                    : DesignationStatus.ACTIVE;

            const result = await this.designationsService.updateDesignation(
                payload.id,
                payload.userId,
                { status: newStatus }
            );

            return {
                success: true,
                data: result,
                message: `Designation status updated to ${newStatus}`
            };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to toggle designation status',
                statusCode: error.status || 500
            };
        }
    }
}
