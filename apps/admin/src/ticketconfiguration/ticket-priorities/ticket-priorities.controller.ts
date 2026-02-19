import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { TicketPrioritiesService } from './ticket-priorities.service';
import type { CreateTicketPriorityDto } from './dto/create-ticket-priority.dto';
import type { UpdateTicketPriorityDto } from './dto/update-ticket-priority.dto';

@Controller()
export class TicketPrioritiesController {
    constructor(
        private readonly ticketPrioritiesService: TicketPrioritiesService
    ) {}

    @MessagePattern('ticketconfiguration.priorities.create')
    async create(
        data: CreateTicketPriorityDto & {
            userId: string;
            authorization?: string;
        }
    ) {
        const { userId, authorization, ...createTicketPriorityDto } = data;
        return this.ticketPrioritiesService.create(
            createTicketPriorityDto,
            userId
        );
    }

    @MessagePattern('ticketconfiguration.priorities.findAll')
    async findAll(data: { userId: string }) {
        return this.ticketPrioritiesService.findAll(data.userId);
    }

    @MessagePattern('ticketconfiguration.priorities.findByProjectID')
    async findAllByProjectID(data: { projectId: string; enabled?: boolean }) {
        return this.ticketPrioritiesService.findAllByProjectID(
            data.projectId,
            data.enabled
        );
    }

    @MessagePattern('ticketconfiguration.priorities.findOne')
    async findOne(data: { id: string; userId: string }) {
        return this.ticketPrioritiesService.findOne(data.id, data.userId);
    }

    @MessagePattern('ticketconfiguration.priorities.update')
    async update(
        data: UpdateTicketPriorityDto & {
            id: string;
            userId: string;
            authorization?: string;
        }
    ) {
        const { id, userId, authorization, ...updateTicketPriorityDto } = data;
        return this.ticketPrioritiesService.update(
            id,
            updateTicketPriorityDto,
            userId
        );
    }

    @MessagePattern('ticketconfiguration.priorities.remove')
    async remove(data: { id: string; userId: string }) {
        return this.ticketPrioritiesService.remove(data.id, data.userId);
    }
}
