import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { ContactsService } from './contacts.service';
import { CreateContactDto } from './dto/create-contact.dto';
import { UpdateContactDto } from './dto/update-contact.dto';

@Controller()
export class ContactsController {
    constructor(private readonly contactsService: ContactsService) { }

    @MessagePattern('orders.contacts.create')
    create(@Payload() payload: { createContactDto: any; userId: string }) {
        return this.contactsService.create(
            payload.createContactDto,
            payload.userId
        );
    }

    @MessagePattern('orders.contacts.findAll')
    findAll(
        @Payload() payload: {
            userId: string;
            projectId: string,
            query: {
                page?: number;
                limit?: number;
                search?: string;
            }
        }
    ) {
        console.log('query', payload.query)
        return this.contactsService.findAll(payload.userId, payload.projectId, payload.query);
    }

    @MessagePattern('orders.contacts.findOne')
    findOne(@Payload() payload: { id: string; userId: string }) {
        return this.contactsService.findOne(payload.id, payload.userId);
    }

    @MessagePattern('orders.contacts.update')
    update(
        @Payload()
        payload: {
            contactId: string;
            updateContactDto: UpdateContactDto;
            userId: string;
        }
    ) {
        console.log(payload);

        return this.contactsService.update(
            payload.contactId,
            payload.updateContactDto,
            payload.userId
        );
    }

    @MessagePattern('orders.contacts.remove')
    remove(@Payload() payload: { id: string; userId: string }) {
        return this.contactsService.remove(payload.id, payload.userId);
    }

    @MessagePattern('orders.clientContacts.findAll')
    async getClientContacts(@Payload() payload: { clientId: string }) {
        return await this.contactsService.getClientContacts(payload.clientId);
    }
}
