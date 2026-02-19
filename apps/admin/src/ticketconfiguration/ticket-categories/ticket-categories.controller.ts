import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { TicketCategoriesService } from './ticket-categories.service';
import type { CreateTicketCategoryDto } from './dto/create-ticket-category.dto';
import type { UpdateTicketCategoryDto } from './dto/update-ticket-category.dto';

@Controller()
export class TicketCategoriesController {
    constructor(
        private readonly ticketCategoriesService: TicketCategoriesService
    ) {}

    @MessagePattern('ticketconfiguration.categories.create')
    async create(
        data: CreateTicketCategoryDto & {
            userId: string;
            authorization?: string;
        }
    ) {
        const { userId, authorization, ...createTicketCategoryDto } = data;
        return this.ticketCategoriesService.create(
            createTicketCategoryDto,
            userId
        );
    }

    @MessagePattern('ticketconfiguration.categories.findAll')
    async findAll(data: { userId: string }) {
        return this.ticketCategoriesService.findAll(data.userId);
    }

    @MessagePattern('ticketconfiguration.categories.findAllByProjectId')
    async findAllByProjectID(data: { projectId: string; enabled?: boolean }) {
        return this.ticketCategoriesService.findAllByProjectId(
            data.projectId,
            data.enabled
        );
    }

    @MessagePattern('ticketconfiguration.categories.findOne')
    async findOne(data: { id: string; userId: string }) {
        return this.ticketCategoriesService.findOne(data.id, data.userId);
    }

    @MessagePattern('ticketconfiguration.categories.update')
    async update(
        data: UpdateTicketCategoryDto & {
            id: string;
            userId: string;
            authorization?: string;
        }
    ) {
        const { id, userId, authorization, ...updateTicketCategoryDto } = data;
        return this.ticketCategoriesService.update(
            id,
            updateTicketCategoryDto,
            userId
        );
    }

    @MessagePattern('ticketconfiguration.categories.remove')
    async remove(data: { id: string; userId: string }) {
        return this.ticketCategoriesService.remove(data.id, data.userId);
    }
}
