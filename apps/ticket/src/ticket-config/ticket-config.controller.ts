import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { TicketConfigService } from './ticket-config.service';
import { CreateTicketConfigDto } from './dto/create-ticket-config.dto';
import { UpdateTicketConfigDto } from './dto/update-ticket-config.dto';
import { domainToASCII } from 'url';

@Controller('tickets-service.ticket-configs')
export class TicketConfigController {
    constructor(private readonly ticketConfigService: TicketConfigService) { }

    @MessagePattern('tickets-service.ticket-configs.create')
    create(@Payload() createTicketConfigDto: CreateTicketConfigDto) {
        return this.ticketConfigService.create(createTicketConfigDto);
    }

    @MessagePattern('tickets-service.ticket-configs.findAll')
    findAll(@Payload() payload: any) {
        return this.ticketConfigService.findAll(payload.user_id, payload.project_id);
    }

    @MessagePattern('tickets-service.ticket-configs.findOne')
    findOne(@Payload() id: string) {
        return this.ticketConfigService.findOne(id);
    }

    @MessagePattern('tickets-service.ticket-configs.findbyDomain')
    findOneByDomain(@Payload() payload: { domain: string, project_id: string }) {
        return this.ticketConfigService.findByDomain(payload.domain, payload.project_id);
    }

    @MessagePattern('tickets-service.ticket-configs.update')
    update(@Payload() data: any) {
        const { id, updateTicketConfigDto } = data;
        return this.ticketConfigService.update(id, updateTicketConfigDto);
    }

    @MessagePattern('tickets-service.ticket-configs.remove')
    remove(@Payload() id: string) {
        return this.ticketConfigService.remove(id);
    }
}
