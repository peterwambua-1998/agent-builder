// TicketPrioritiesService - Updated with userId pattern
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { TicketPriority } from './models/ticket-priority.model';
import type { CreateTicketPriorityDto } from './dto/create-ticket-priority.dto';
import type { UpdateTicketPriorityDto } from './dto/update-ticket-priority.dto';

@Injectable()
export class TicketPrioritiesService {
    constructor(
        @InjectModel(TicketPriority)
        private readonly ticketPriorityModel: typeof TicketPriority
    ) {}

    async create(
        createTicketPriorityDto: CreateTicketPriorityDto,
        userId: string
    ): Promise<{
        success: boolean;
        message: string;
        data?: TicketPriority;
        error?: string;
    }> {
        try {
            const ticketPriority = await this.ticketPriorityModel.create({
                ...createTicketPriorityDto,
                userId
            } as any);

            return {
                success: true,
                message: 'Ticket priority created successfully',
                data: ticketPriority
            };
        } catch (error) {
            return {
                success: false,
                message: 'Ticket priority creation failed',
                error: error.message
            };
        }
    }

    async findAll(userId: string): Promise<{
        success: boolean;
        message: string;
        data?: TicketPriority[];
        error?: string;
    }> {
        try {
            const priorities = await this.ticketPriorityModel.findAll({
                where: { userId },
                order: [['createdAt', 'DESC']]
            });

            return {
                success: true,
                message: 'Ticket priorities retrieved successfully',
                data: priorities
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to retrieve ticket priorities',
                error: error.message
            };
        }
    }

    async findAllByProjectID(
        projectId: string,
        enabled: boolean = true
    ): Promise<{
        success: boolean;
        message: string;
        data?: TicketPriority[];
        error?: string;
    }> {
        try {
            const priorities = await this.ticketPriorityModel.findAll({
                where: { projectId, enabled },
                order: [['createdAt', 'DESC']]
            });

            return {
                success: true,
                message:
                    'Ticket priorities retrieved successfully by projectId',
                data: priorities
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to retrieve ticket priorities by projectId',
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
        data?: TicketPriority;
        error?: string;
    }> {
        try {
            const whereClause: any = { id };
            if (userId) {
                whereClause.userId = userId;
            }
            const ticketPriority = await this.ticketPriorityModel.findOne({
                where: whereClause
            });

            if (!ticketPriority) {
                return {
                    success: false,
                    message: 'Ticket priority not found',
                    error: `Ticket priority with ID ${id} not found for this user`
                };
            }

            return {
                success: true,
                message: 'Ticket priority retrieved successfully',
                data: ticketPriority
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to retrieve ticket priority',
                error: error.message
            };
        }
    }

    async update(
        id: string,
        updateTicketPriorityDto: UpdateTicketPriorityDto,
        userId: string
    ): Promise<{
        success: boolean;
        message: string;
        data?: TicketPriority;
        error?: string;
    }> {
        try {
            const priorityResult = await this.findOne(id, userId);
            if (!priorityResult.success) {
                return priorityResult;
            }

            const ticketPriority = priorityResult.data!;
            await ticketPriority.update(updateTicketPriorityDto);

            return {
                success: true,
                message: 'Ticket priority updated successfully',
                data: ticketPriority
            };
        } catch (error) {
            return {
                success: false,
                message: 'Ticket priority update failed',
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
            const priorityResult = await this.findOne(id, userId);
            if (!priorityResult.success) {
                return {
                    success: false,
                    message: 'Ticket priority deletion failed',
                    error: priorityResult.error
                };
            }

            await priorityResult.data!.destroy();

            return {
                success: true,
                message: 'Ticket priority deleted successfully'
            };
        } catch (error) {
            return {
                success: false,
                message: 'Ticket priority deletion failed',
                error: error.message
            };
        }
    }
}
