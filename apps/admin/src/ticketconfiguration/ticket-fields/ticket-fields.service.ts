// TicketFieldsService - Updated with userId pattern
import { Injectable } from '@nestjs/common';
import { TicketField } from './models/ticket-field.model';
import type { CreateTicketFieldDto } from './dto/create-ticket-field.dto';
import type { UpdateTicketFieldDto } from './dto/update-ticket-field.dto';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class TicketFieldsService {
    constructor(
        @InjectModel(TicketField)
        private readonly ticketFieldModel: typeof TicketField
    ) {}

    async create(
        createTicketFieldDto: CreateTicketFieldDto,
        userId: string
    ): Promise<{
        success: boolean;
        message: string;
        data?: TicketField;
        error?: string;
    }> {
        try {
            const ticketField = await this.ticketFieldModel.create({
                ...createTicketFieldDto,
                userId
            } as any);

            return {
                success: true,
                message: 'Ticket field created successfully',
                data: ticketField
            };
        } catch (error) {
            return {
                success: false,
                message: 'Ticket field creation failed',
                error: error.message
            };
        }
    }

    async findAll(userId: string): Promise<{
        success: boolean;
        message: string;
        data?: TicketField[];
        error?: string;
    }> {
        try {
            const fields = await this.ticketFieldModel.findAll({
                where: { userId },
                order: [['createdAt', 'DESC']]
            });

            return {
                success: true,
                message: 'Ticket fields retrieved successfully',
                data: fields
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to retrieve ticket fields',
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
        data?: TicketField;
        error?: string;
    }> {
        try {
            const ticketField = await this.ticketFieldModel.findOne({
                where: { id, userId }
            });

            if (!ticketField) {
                return {
                    success: false,
                    message: 'Ticket field not found',
                    error: `Ticket field with ID ${id} not found for this user`
                };
            }

            return {
                success: true,
                message: 'Ticket field retrieved successfully',
                data: ticketField
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to retrieve ticket field',
                error: error.message
            };
        }
    }

    async update(
        id: string,
        updateTicketFieldDto: UpdateTicketFieldDto,
        userId: string
    ): Promise<{
        success: boolean;
        message: string;
        data?: TicketField;
        error?: string;
    }> {
        try {
            console.log('Update called with:', {
                id,
                updateTicketFieldDto,
                userId
            });

            const fieldResult = await this.findOne(id, userId);
            if (!fieldResult.success) {
                console.log('Field not found:', fieldResult);
                return fieldResult;
            }

            const ticketField = fieldResult.data!;
            console.log('Field before update:', ticketField);

            // Log the actual update operation
            const updateResult = await ticketField.update(updateTicketFieldDto);
            console.log('Update result:', updateResult);

            // Reload from database to verify
            await ticketField.reload();
            console.log('Field after update and reload:', ticketField);

            return {
                success: true,
                message: 'Ticket field updated successfully',
                data: ticketField
            };
        } catch (error) {
            console.error('Update error:', error);
            return {
                success: false,
                message: 'Ticket field update failed',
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
            const fieldResult = await this.findOne(id, userId);
            if (!fieldResult.success) {
                return {
                    success: false,
                    message: 'Ticket field deletion failed',
                    error: fieldResult.error
                };
            }

            await fieldResult.data!.destroy();

            return {
                success: true,
                message: 'Ticket field deleted successfully'
            };
        } catch (error) {
            return {
                success: false,
                message: 'Ticket field deletion failed',
                error: error.message
            };
        }
    }
}
