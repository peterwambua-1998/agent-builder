import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { TicketFieldsService } from './ticket-fields.service';
import type { CreateTicketFieldDto } from './dto/create-ticket-field.dto';
import type { UpdateTicketFieldDto } from './dto/update-ticket-field.dto';

@Controller()
export class TicketFieldsController {
    constructor(private readonly ticketFieldsService: TicketFieldsService) {}

    @MessagePattern('ticketconfiguration.fields.create')
    async create(
        data: CreateTicketFieldDto & { userId: string; authorization?: string }
    ) {
        const { userId, authorization, ...createTicketFieldDto } = data;
        return this.ticketFieldsService.create(createTicketFieldDto, userId);
    }

    @MessagePattern('ticketconfiguration.fields.findAll')
    async findAll(data: { userId: string }) {
        return this.ticketFieldsService.findAll(data.userId);
    }

    @MessagePattern('ticketconfiguration.fields.findOne')
    async findOne(data: { id: string; userId: string }) {
        return this.ticketFieldsService.findOne(data.id, data.userId);
    }

    @MessagePattern('ticketconfiguration.fields.update')
    async update(
        @Payload() data: UpdateTicketFieldDto & { id: string; userId: string }
    ) {
        const { id, userId, ...updateTicketFieldDto } = data;
        return this.ticketFieldsService.update(
            id,
            updateTicketFieldDto,
            userId
        );
    }

    @MessagePattern('ticketconfiguration.fields.remove')
    async remove(data: { id: string; userId: string }) {
        return this.ticketFieldsService.remove(data.id, data.userId);
    }
}
