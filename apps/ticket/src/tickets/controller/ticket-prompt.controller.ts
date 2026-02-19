import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { CreateTicketPromptDto, UpdateTicketPromptDto } from '../dto/create-ticket-prompt.dto';
import { TicketPromptService } from '../service/ticket-prompt.service';

@Controller()
export class TicketPromptController {
    constructor(
        private readonly ticketPromptService: TicketPromptService,
    ) { }

    /* ---------------- CREATE ---------------- */

    @MessagePattern('ticket_prompt.create')
    create(@Payload() dto: CreateTicketPromptDto) {
        return this.ticketPromptService.create(dto);
    }

    /* ---------------- READ ---------------- */

    @MessagePattern('ticket_prompt.find_all')
    findAll() {
        return this.ticketPromptService.findAll();
    }

    @MessagePattern('ticket_prompt.find_one')
    findOne(@Payload('id') id: string) {
        return this.ticketPromptService.findOne(id);
    }

    /**
     * Get prompt for project
     */
    @MessagePattern('ticket_prompt.find_by_project')
    findByProject(
        @Payload() payload: { projectId: string; user_id?: string },
    ) {
        const { projectId, user_id } = payload;

        return this.ticketPromptService.findByProject(projectId, user_id);
    }


    /* ---------------- UPDATE ---------------- */

    @MessagePattern('ticket_prompt.update')
    update(
        @Payload('id') id: string,
        @Payload('data') dto: UpdateTicketPromptDto,
    ) {
        return this.ticketPromptService.update(id, dto);
    }

    /* ---------------- DELETE ---------------- */

    @MessagePattern('ticket_prompt.delete')
    remove(@Payload('id') id: string) {
        return this.ticketPromptService.remove(id);
    }
}
