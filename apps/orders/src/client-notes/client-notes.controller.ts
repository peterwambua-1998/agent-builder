import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { ClientNotesService } from './client-notes.service';
import { CreateClientNoteDto } from './dto/create-client-note.dto';
import { UpdateClientNoteDto } from './dto/update-client-note.dto';

@Controller()
export class ClientNotesController {
    constructor(private readonly clientNotesService: ClientNotesService) {}

    @MessagePattern('orders.clientNotes.create')
    create(@Payload() payload: { dto: CreateClientNoteDto; userId: string }) {
        return this.clientNotesService.create(payload.dto, payload.userId);
    }

    @MessagePattern('orders.clientNotes.findAll')
    findAll(@Payload() payload: { userId: string; clientId: string }) {
        return this.clientNotesService.findAll(
            payload.userId,
            payload.clientId
        );
    }

    @MessagePattern('orders.clientNotes.findOne')
    findOne(@Payload() payload: { id: string; userId: string }) {
        return this.clientNotesService.findOne(payload.id, payload.userId);
    }

    @MessagePattern('orders.clientNotes.update')
    update(
        @Payload()
        payload: {
            id: string;
            updateClientNoteDto: UpdateClientNoteDto;
            userId: string;
        }
    ) {
        return this.clientNotesService.update(
            payload.id,
            payload.updateClientNoteDto,
            payload.userId
        );
    }

    @MessagePattern('orders.clientNotes.remove')
    remove(@Payload() payload: { id: string; userId: string }) {
        return this.clientNotesService.remove(payload.id, payload.userId);
    }
}
