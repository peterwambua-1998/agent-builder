import { Controller, Logger } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { AgentNotesService } from '../service';

@Controller()
export class TicketAgentNotesController {
    private readonly logger = new Logger(TicketAgentNotesController.name);

    constructor(private readonly notesService: AgentNotesService) {}

    // 🟢 Create Note
    @MessagePattern('tickets-service.agent-notes.create')
    async createNote(
        @Payload() payload: { ticketId: string; agentId: string; note: string }
    ) {
        return await this.notesService.createNote(
            payload.ticketId,
            payload.agentId,
            payload.note
        );
    }

    // 🔵 Get Notes by Ticket ID
    @MessagePattern('tickets-service.agent-notes.findByTicket')
    async findNotesByTicket(@Payload() payload: { ticketId: string }) {
        return await this.notesService.getNotesByTicket(payload.ticketId);
    }

    // 🟠 Update Note
    @MessagePattern('tickets-service.agent-notes.update')
    async updateNote(
        @Payload() payload: { noteId: string; note: string; agentId: string }
    ) {
        return await this.notesService.updateNote(
            payload.noteId,
            payload.agentId,
            payload.note
        );
    }

    // 🔴 Delete Note
    @MessagePattern('tickets-service.agent-notes.delete')
    async deleteNote(@Payload() payload: { noteId: string; agentId: string }) {
        return await this.notesService.deleteNote(
            payload.noteId,
            payload.agentId
        );
    }

    @MessagePattern('tickets-service.agent-notes.findAll')
    async findAllNote(
        @Payload()
        payload: {
            ticketId?: string;
            agentId?: string;
            page?: number;
            limit?: number;
        }
    ) {
        const { ticketId, agentId, page, limit } = payload;

        return await this.notesService.findAll({
            page,
            limit,
            filters: {
                ...(ticketId ? { ticketId } : {}),
                ...(agentId ? { agentId } : {})
            }
        });
    }
}
