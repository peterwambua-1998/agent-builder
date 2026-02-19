import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { TicketsService } from '../service/tickets.service';
import { CreateTicketDto } from '../dto/create-ticket.dto';
import { UpdateTicketDto } from '../dto/update-ticket.dto';
import { TicketAgentService } from '../service';

@Controller('tickets-service.tickets')
export class TicketsController {
    constructor(
        private readonly ticketAgentService: TicketAgentService,
        private readonly ticketsService: TicketsService) { }

    @MessagePattern('tickets-service.tickets.create')
    create(@Payload() createTicketDto: any) {
        return this.ticketsService.create(createTicketDto);
    }

    @MessagePattern('tickets-service.tickets.findAll')
    findAll(
        @Payload() data: { project_id: string; page?: number; limit?: number }
    ) {
        const { project_id, page = 1, limit = 10 } = data; // add defaults to avoid undefined
        console.log({ page, limit }, '<<< incoming pagination params');
        return this.ticketsService.findAll(project_id, page, limit);
    }

    @MessagePattern('tickets-service.tickets.findOne')
    findOne(@Payload() id: string) {
        return this.ticketsService.findOne(id);
    }

    @MessagePattern('tickets-service.tickets.findByAgent')
    findByAgent(
        @Payload() payload: { agentId: string; page?: number; limit?: number }
    ) {
        const { agentId, page = 1, limit = 10 } = payload;
        return this.ticketsService.getTicketsAssignedToAgent(
            agentId,
            page,
            limit
        );
    }

    @MessagePattern('tickets-service.tickets.findByAgentTicketSummary')
    findByAgentSummary(@Payload() payload: { agentId: string }) {
        const { agentId } = payload;
        return this.ticketsService.getTicketStatusSummaryByAgent(agentId);
    }

    @MessagePattern('tickets-service.tickets.dueDateSummary')
    async getTicketSummary(@Payload() payload: { agentId: string }) {
        return this.ticketsService.getTicketSummary(payload.agentId);
    }

    @MessagePattern('tickets-service.tickets.similarAssignees---')
    similarAssignees(@Payload() id: string) {
        //  return this.ticketsService.getSimilarAssignees(id);
    }

    @MessagePattern('tickets-service.tickets.update')
    update(@Payload() data: any) {
        const { id, updateTicketDto } = data;
        return this.ticketsService.update(id, updateTicketDto);
    }

    @MessagePattern('tickets-service.ticketsLoad.perAgent')
    agentLoad(@Payload() agentId: string) {
        return this.ticketsService.ticketsLoadPerAgent(agentId);
    }

    @MessagePattern('tickets-service.tickets.getAgentsAssignedToUser')
    getAgentsAssignedToUser(
        @Payload() payload: { userId: string; currentTicketId: string; page?: number; limit?: number }
    ) {
        const { userId, currentTicketId, page = 1, limit = 10 } = payload;
        return this.ticketsService.getAgentsAssignedToUser(userId, currentTicketId, page, limit);
    }

    @MessagePattern('tickets-service.tickets.getTicketAssignedToCategory')
    getTicketAssignedToCategory(
        @Payload()
        payload: {
            categoryId: string;
            currentTicketId: string;
            page?: number;
            limit?: number;
        }
    ) {
        const { categoryId, currentTicketId, page = 1, limit = 10 } = payload;
        return this.ticketsService.getAgentsAssignedToCategory(
            categoryId,
            currentTicketId,
            page,
            limit
        );
    }

    @MessagePattern('tickets-service.tickets.softRemove')
    softRemove(@Payload() id: string) {
        return this.ticketsService.softRemove(id);
    }

    @MessagePattern('tickets-service.tickets.hardRemove')
    hardRemove(@Payload() id: string) {
        return this.ticketsService.hardRemove(id);
    }

    @MessagePattern('tickets-service.tickets.findbyRequesterphone')
    findByRequesterPhone(
        @Payload()
        payload: {
            requesterPhone: string;
            project_id: string;
            page?: number;
            limit?: number;
        }
    ) {
        const { requesterPhone, project_id, page = 1, limit = 10 } = payload;
        return this.ticketsService.findByRequesterPhone(
            requesterPhone,
            project_id,
            page,
            limit
        );
    }
    @MessagePattern('tickets-service.tickets.findbyTicketnumber')
    findByTicketNumber(
        @Payload() payload: { ticketNumber: string; identifier: string }
    ) {
        const { ticketNumber, identifier } = payload;
        return this.ticketsService.findByTicketNumber(ticketNumber, identifier);
    }

    @MessagePattern('tickets-service.tickets.invokeAgent')
    invokeAgent(@Payload() payload: {
        userPrompt: string, userId: string, project_id: string, analyze?: boolean
    }) {
        const { userPrompt, userId, project_id, analyze } = payload;
        console.log('Controller - invokeAgent called with payload:', payload);
        return this.ticketAgentService.invokeTicketAgent(userPrompt, userId, project_id, analyze);
    }

    @MessagePattern('tickets-service.tickets.chatwithAgent')
    conversationWithAgent(@Payload() payload: { userPrompt: string, sessionId: string, userId: string, project_id: string }) {
        console.log('Controller - conversationWithAgent called with payload:', payload);
        const { userPrompt, sessionId, userId, project_id } = payload;
        return this.ticketAgentService.startConversation(sessionId, userPrompt, userId, project_id);
    }

    @MessagePattern('tickets-service.tickets.streamAgent')
    streamAgent(@Payload() payload: { userPrompt: string, userId: string, projectId: string }) {
        const { userPrompt, userId, projectId } = payload;
        return this.ticketAgentService.streamTicketAgent(userPrompt, userId, projectId);
    }
}
