import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { TicketResponseService } from '../service/ticket-response.service';
import { CreateTicketResponseDto } from '../dto/create-ticket-response.dto';

@Controller('tickets-service.ticket-response')
export class TicketResponseController {
    constructor(
        private readonly ticketResponseService: TicketResponseService
    ) {}

    @MessagePattern('tickets-service.ticket-response.create')
    createResponse(@Payload() createResponseDto: any) {
        return this.ticketResponseService.createResponse(createResponseDto);
    }

    @MessagePattern('tickets-service.ticket-response.findAll')
    findAllResponses(
        @Payload() data: { page?: number; limit?: number; filters?: any }
    ) {
        console.log(data, 222222222222222222222222);
        const { page, limit, filters } = data;
        return this.ticketResponseService.findAllResponses(
            page,
            limit,
            filters
        );
    }

    @MessagePattern('tickets-service.ticket-response.findByTicket')
    findResponsesByTicket(
        @Payload() data: { ticketId: string; includeInternal?: boolean }
    ) {
        const { ticketId, includeInternal = false } = data;
        return this.ticketResponseService.findResponsesByTicketId(
            ticketId,
            includeInternal
        );
    }

    @MessagePattern('tickets-service.ticket-response.findOne')
    findOneResponse(@Payload() id: string) {
        return this.ticketResponseService.findResponseById(id);
    }

    @MessagePattern('tickets-service.ticket-response.markAsRead')
    markResponseAsRead(@Payload() data: { id: string; readAt?: string }) {
        const { id, readAt } = data;
        const readDate = readAt ? new Date(readAt) : undefined;
        return this.ticketResponseService.markResponseAsRead(id, readDate);
    }

    @MessagePattern('tickets-service.ticket-response.updateVisibility')
    updateResponseVisibility(
        @Payload() data: { id: string; isPublic: boolean }
    ) {
        const { id, isPublic } = data;
        return this.ticketResponseService.updateResponseVisibility(
            id,
            isPublic
        );
    }

    @MessagePattern('tickets-service.ticket-response.remove')
    removeResponse(@Payload() id: string) {
        return this.ticketResponseService.deleteResponse(id);
    }

    @MessagePattern('tickets-service.ticket-response.statistics')
    getResponseStatistics(@Payload() data?: { ticketId?: string }) {
        const ticketId = data?.ticketId;
        return this.ticketResponseService.getResponseStatistics(ticketId);
    }

    @MessagePattern('tickets-service.ticket-response.conversation')
    getTicketConversation(
        @Payload() data: { ticketId: string; includeInternal?: boolean }
    ) {
        const { ticketId, includeInternal = false } = data;
        return this.ticketResponseService.getTicketConversation(
            ticketId,
            includeInternal
        );
    }

    @MessagePattern('tickets-service.ticket-response.timeline')
    getTicketTimeline(
        @Payload() data: { ticketId: string; includeInternal?: boolean }
    ) {
        const { ticketId, includeInternal = false } = data;
        return this.ticketResponseService.getTicketTimeline(
            ticketId,
            includeInternal
        );
    }
}
