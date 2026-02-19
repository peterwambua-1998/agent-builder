import {
    Controller,
    Get,
    Post,
    Body,
    Patch,
    Param,
    Delete,
    Query
} from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { TicketFeedbackService } from '../service/ticket-feedback.service';
import { CreateTicketFeedbackDto } from '../dto/create-ticket-feedback.dto';

@Controller('tickets-service.ticket-feedback')
export class TicketFeedbackController {
    constructor(
        private readonly ticketFeedbackService: TicketFeedbackService
    ) {}

    @MessagePattern('tickets-service.ticket-feedback.create')
    createFeedback(
        @Payload() createFeedbackDto: Partial<CreateTicketFeedbackDto>
    ) {
        return this.ticketFeedbackService.createFeedback(createFeedbackDto);
    }

    @MessagePattern('tickets-service.ticket-feedback.findAll')
    findAllFeedback(
        @Payload() data: { page?: number; limit?: number; filters?: any }
    ) {
        const { page = 1, limit = 10, filters } = data;
        return this.ticketFeedbackService.findAllFeedback(page, limit, filters);
    }

    @MessagePattern('tickets-service.ticket-feedback.findByTicket')
    findFeedbackByTicket(@Payload() ticketId: string) {
        return this.ticketFeedbackService.findFeedbacksByTicketId(ticketId);
    }

    @MessagePattern('tickets-service.ticket-feedback.findOne')
    findOneFeedback(@Payload() id: string) {
        return this.ticketFeedbackService.findFeedbackById(id);
    }

    @MessagePattern('tickets-service.ticket-feedback.updateVisibility')
    updateFeedbackVisibility(
        @Payload() data: { id: string; isPublic: boolean }
    ) {
        const { id, isPublic } = data;
        return this.ticketFeedbackService.updateFeedbackVisibility(
            id,
            isPublic
        );
    }

    @MessagePattern('tickets-service.ticket-feedback.remove')
    removeFeedback(@Payload() id: string) {
        return this.ticketFeedbackService.deleteFeedback(id);
    }

    @MessagePattern('tickets-service.ticket-feedback.statistics')
    getFeedbackStatistics() {
        return this.ticketFeedbackService.getFeedbackStatistics();
    }
}
