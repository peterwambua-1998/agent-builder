// TicketStatusesService - Updated with userId pattern
import { Injectable } from '@nestjs/common';
import { TicketStatus } from './models/ticket-status.model';
import type { CreateTicketStatusDto } from './dto/create-ticket-status.dto';
import type { UpdateTicketStatusDto } from './dto/update-ticket-status.dto';
import { InjectModel } from '@nestjs/sequelize';
import { Op } from 'sequelize';

@Injectable()
export class TicketStatusesService {
    constructor(
        @InjectModel(TicketStatus)
        private readonly ticketStatusModel: typeof TicketStatus
    ) {}

    async create(
        createTicketStatusDto: CreateTicketStatusDto,
        userId: string
    ): Promise<{
        success: boolean;
        message: string;
        data?: TicketStatus;
        error?: string;
    }> {
        try {
            // If the new status is set as default, unset any existing default for the same project
            if (createTicketStatusDto.isDefault) {
                await this.ticketStatusModel.update(
                    { isDefault: false },
                    {
                        where: {
                            projectId: createTicketStatusDto.projectId,
                            isDefault: true
                        }
                    }
                );
            }

            // Create the new ticket status
            const ticketStatus = await this.ticketStatusModel.create({
                ...createTicketStatusDto,
                userId
            } as any);

            return {
                success: true,
                message: 'Ticket status created successfully',
                data: ticketStatus
            };
        } catch (error: any) {
            return {
                success: false,
                message: 'Ticket status creation failed',
                error: error.message
            };
        }
    }

    async findAll(userId: string): Promise<{
        success: boolean;
        message: string;
        data?: TicketStatus[];
        error?: string;
    }> {
        try {
            const statuses = await this.ticketStatusModel.findAll({
                where: { userId },
                order: [['createdAt', 'DESC']]
            });

            return {
                success: true,
                message: 'Ticket statuses retrieved successfully',
                data: statuses
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to retrieve ticket statuses',
                error: error.message
            };
        }
    }

    async findByEnabled(
        enabled: boolean,
        userId: string
    ): Promise<{
        success: boolean;
        message: string;
        data?: TicketStatus[];
        error?: string;
    }> {
        try {
            const statuses = await this.ticketStatusModel.findAll({
                where: { enabled, userId },
                order: [['createdAt', 'DESC']]
            });

            return {
                success: true,
                message: 'Ticket statuses retrieved successfully',
                data: statuses
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to retrieve ticket statuses by enabled status',
                error: error.message
            };
        }
    }

    async findByProjectId(
        projectId: string,
        enabled: boolean = true
    ): Promise<{
        success: boolean;
        message: string;
        data?: TicketStatus[];
        error?: string;
    }> {
        try {
            const statuses = await this.ticketStatusModel.findAll({
                where: { enabled, projectId },
                order: [['createdAt', 'DESC']]
            });

            return {
                success: true,
                message: 'Ticket statuses retrieved successfully',
                data: statuses
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to retrieve ticket statuses by enabled status',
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
        data?: TicketStatus;
        error?: string;
    }> {
        try {
            const whereClause: any = { id };
            if (userId) {
                whereClause.userId = userId;
            }

            const ticketStatus = await this.ticketStatusModel.findOne({
                where: whereClause
            });

            if (!ticketStatus) {
                return {
                    success: false,
                    message: 'Ticket status not found',
                    error: `Ticket status with ID ${id} not found for this user`
                };
            }

            return {
                success: true,
                message: 'Ticket status retrieved successfully',
                data: ticketStatus
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to retrieve ticket status',
                error: error.message
            };
        }
    }

    async update(
        id: string,
        updateTicketStatusDto: UpdateTicketStatusDto,
        userId: string
    ): Promise<{
        success: boolean;
        message: string;
        data?: TicketStatus;
        error?: string;
    }> {
        try {
            // Retrieve the existing status
            const statusResult = await this.findOne(id, userId);
            if (!statusResult.success) {
                return statusResult;
            }

            const ticketStatus = statusResult.data!;

            // If updating to default, unset any other default status for the same project
            if (updateTicketStatusDto.isDefault) {
                await this.ticketStatusModel.update(
                    { isDefault: false },
                    {
                        where: {
                            // projectId: ticketStatus.projectId,
                            isDefault: true,
                            id: { [Op.ne]: ticketStatus.id } // exclude current status
                        }
                    }
                );
            }

            // Update the status
            await ticketStatus.update(updateTicketStatusDto);

            return {
                success: true,
                message: 'Ticket status updated successfully',
                data: ticketStatus
            };
        } catch (error: any) {
            return {
                success: false,
                message: 'Ticket status update failed',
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
            const statusResult = await this.findOne(id, userId);
            if (!statusResult.success) {
                return {
                    success: false,
                    message: 'Ticket status deletion failed',
                    error: statusResult.error
                };
            }

            await statusResult.data!.destroy();

            return {
                success: true,
                message: 'Ticket status deleted successfully'
            };
        } catch (error) {
            return {
                success: false,
                message: 'Ticket status deletion failed',
                error: error.message
            };
        }
    }
}
