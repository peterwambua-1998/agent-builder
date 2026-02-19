import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { ClientDocumentsService } from './client-documents.service';
import { CreateClientDocumentDto } from './dto/create-client-document.dto';
import { UpdateClientDocumentDto } from './dto/update-client-document.dto';

@Controller()
export class ClientDocumentsController {
    constructor(
        private readonly clientDocumentsService: ClientDocumentsService
    ) {}

    @MessagePattern('orders.clientDocuments.create')
    create(
        @Payload() payload: { dto: CreateClientDocumentDto; userId: string }
    ) {
        return this.clientDocumentsService.create(payload.dto, payload.userId);
    }

    @MessagePattern('orders.clientDocuments.findAll')
    findAll(@Payload() payload: { userId: string; clientId: string }) {
        return this.clientDocumentsService.findAll(
            payload.userId,
            payload.clientId
        );
    }

    @MessagePattern('orders.clientDocuments.findOne')
    findOne(@Payload() payload: { id: string; userId: string }) {
        return this.clientDocumentsService.findOne(payload.id, payload.userId);
    }

    @MessagePattern('orders.clientDocuments.update')
    update(
        @Payload()
        payload: {
            id: string;
            updateClientDocumentDto: UpdateClientDocumentDto;
            userId: string;
        }
    ) {
        return this.clientDocumentsService.update(
            payload.id,
            payload.updateClientDocumentDto,
            payload.userId
        );
    }

    @MessagePattern('orders.clientDocuments.remove')
    remove(@Payload() payload: { id: string; userId: string }) {
        return this.clientDocumentsService.remove(payload.id, payload.userId);
    }
}
