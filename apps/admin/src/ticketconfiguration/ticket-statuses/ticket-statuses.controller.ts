import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { TicketStatusesService } from './ticket-statuses.service';
import type { CreateTicketStatusDto } from './dto/create-ticket-status.dto';
import type { UpdateTicketStatusDto } from './dto/update-ticket-status.dto';

@Controller()
export class TicketStatusesController {
    constructor(
        private readonly ticketStatusesService: TicketStatusesService
    ) {}

    @MessagePattern('ticketconfiguration.statuses.create')
    async create(
        data: CreateTicketStatusDto & { userId: string; authorization?: string }
    ) {
        const { userId, authorization, ...createTicketStatusDto } = data;
        return this.ticketStatusesService.create(createTicketStatusDto, userId);
    }

    @MessagePattern('ticketconfiguration.statuses.findAll')
    async findAll(data: { userId: string }) {
        return this.ticketStatusesService.findAll(data.userId);
    }

    @MessagePattern('ticketconfiguration.statuses.findProjectId')
    async findAllProjectID(data: { projectId: string; enabled: boolean }) {
        return this.ticketStatusesService.findByProjectId(
            data.projectId,
            data.enabled
        );
    }

    @MessagePattern('ticketconfiguration.statuses.findOne')
    async findOne(data: { id: string; userId: string }) {
        return this.ticketStatusesService.findOne(data.id, data.userId);
    }

    @MessagePattern('ticketconfiguration.statuses.update')
    async update(
        data: UpdateTicketStatusDto & {
            id: string;
            userId: string;
            authorization?: string;
        }
    ) {
        const { id, userId, authorization, ...updateTicketStatusDto } = data;
        return this.ticketStatusesService.update(
            id,
            updateTicketStatusDto,
            userId
        );
    }

    @MessagePattern('ticketconfiguration.statuses.remove')
    async remove(data: { id: string; userId: string }) {
        return this.ticketStatusesService.remove(data.id, data.userId);
    }
}
