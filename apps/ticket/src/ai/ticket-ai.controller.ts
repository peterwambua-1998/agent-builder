import { Controller, UseGuards, Logger } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { TicketRagService } from './services/ticket-rag.service';
import { GetTicketAssistanceDto } from './dto/get-ticket-assistance.dto';

@Controller()
export class TicketAiController {
    private readonly logger = new Logger(TicketAiController.name);

    constructor(
      
        private readonly ticketRagService: TicketRagService) {}

    @MessagePattern('tickets-service.ai.getAssistance')
    async getTicketAssistance(@Payload() getTicketAssistanceDto: any) {
        this.logger.log(
            `Received request for AI assistance for ticket ${getTicketAssistanceDto.ticket.id}`
        );
        return this.ticketRagService.getAssistance(getTicketAssistanceDto);
    }

}
