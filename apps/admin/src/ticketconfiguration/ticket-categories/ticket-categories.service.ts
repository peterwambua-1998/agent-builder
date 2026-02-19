import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { TicketCategory } from './models/ticket-category.model';
import type { CreateTicketCategoryDto } from './dto/create-ticket-category.dto';
import type { UpdateTicketCategoryDto } from './dto/update-ticket-category.dto';

@Injectable()
export class TicketCategoriesService {
    constructor(
        @InjectModel(TicketCategory)
        private readonly ticketCategoryModel: typeof TicketCategory
    ) {}

    async create(
        createTicketCategoryDto: CreateTicketCategoryDto,
        userId: string
    ): Promise<{
        success: boolean;
        message: string;
        data?: TicketCategory;
        error?: string;
    }> {
        try {
            const ticketCategory = await this.ticketCategoryModel.create({
                ...createTicketCategoryDto,
                userId
            } as any);

            return {
                success: true,
                message: 'Ticket category created successfully',
                data: ticketCategory
            };
        } catch (error) {
            return {
                success: false,
                message: 'Ticket category creation failed',
                error: error.message
            };
        }
    }

    async findAll(userId: string): Promise<{
        success: boolean;
        message: string;
        data?: TicketCategory[];
        error?: string;
    }> {
        try {
            const categories = await this.ticketCategoryModel.findAll({
                where: { userId },
                include: [
                    {
                        model: TicketCategory,
                        as: 'parentCategory',
                        required: false
                    }
                ],
                order: [['createdAt', 'DESC']]
            });

            return {
                success: true,
                message: 'Ticket categories retrieved successfully',
                data: categories
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to retrieve ticket categories',
                error: error.message
            };
        }
    }

    async findAllByProjectId(
        projectId: string,
        enabled: boolean = true
    ): Promise<{
        success: boolean;
        message: string;
        data?: TicketCategory[];
        error?: string;
    }> {
        try {
            const categories = await this.ticketCategoryModel.findAll({
                where: { projectId, enabled },
                include: [
                    {
                        model: TicketCategory,
                        as: 'parentCategory',
                        required: false
                    }
                ],
                order: [['createdAt', 'DESC']]
            });

            return {
                success: true,
                message: 'Ticket categories retrieved successfully',
                data: categories
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to retrieve ticket categories',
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
        data?: TicketCategory;
        error?: string;
    }> {
        try {
            const whereClause: any = { id };
            if (userId) {
                whereClause.userId = userId;
            }

            const ticketCategory = await this.ticketCategoryModel.findOne({
                where: whereClause,
                include: [
                    {
                        model: TicketCategory,
                        as: 'parentCategory',
                        required: false
                    }
                ]
            });

            if (!ticketCategory) {
                return {
                    success: false,
                    message: 'Ticket category not found',
                    error: `Ticket category with ID ${id} not found for this user`
                };
            }

            return {
                success: true,
                message: 'Ticket category retrieved successfully',
                data: ticketCategory
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to retrieve ticket category',
                error: error.message
            };
        }
    }

    async update(
        id: string,
        updateTicketCategoryDto: UpdateTicketCategoryDto,
        userId: string
    ): Promise<{
        success: boolean;
        message: string;
        data?: TicketCategory;
        error?: string;
    }> {
        try {
            const categoryResult = await this.findOne(id, userId);
            if (!categoryResult.success) {
                return categoryResult;
            }

            const ticketCategory = categoryResult.data!;
            await ticketCategory.update(updateTicketCategoryDto);

            return {
                success: true,
                message: 'Ticket category updated successfully',
                data: ticketCategory
            };
        } catch (error) {
            return {
                success: false,
                message: 'Ticket category update failed',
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
            const categoryResult = await this.findOne(id, userId);
            if (!categoryResult.success) {
                return {
                    success: false,
                    message: 'Ticket category deletion failed',
                    error: categoryResult.error
                };
            }

            await categoryResult.data!.destroy();

            return {
                success: true,
                message: 'Ticket category deleted successfully'
            };
        } catch (error) {
            return {
                success: false,
                message: 'Ticket category deletion failed',
                error: error.message
            };
        }
    }
}
