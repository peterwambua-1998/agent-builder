import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { ContactTagsService } from './contact-tags.service';
import { CreateContactTagDto } from './dto/create-contact-tag.dto';
import { UpdateContactTagDto } from './dto/update-contact-tag.dto';

@Controller()
export class ContactTagsController {
    constructor(private readonly contactTagsService: ContactTagsService) {}

    @MessagePattern('orders.contactTags.create')
    create(@Payload() createContactTagDto: CreateContactTagDto) {
        return this.contactTagsService.create(createContactTagDto);
    }

    @MessagePattern('orders.contactTags.findAll')
    findAll() {
        return this.contactTagsService.findAll();
    }

    @MessagePattern('orders.contactTags.findOne')
    findOne(@Payload() id: string) {
        return this.contactTagsService.findOne(id);
    }

    @MessagePattern('orders.contactTags.update')
    update(
        @Payload()
        payload: {
            id: string;
            updateContactTagDto: UpdateContactTagDto;
        }
    ) {
        return this.contactTagsService.update(
            payload.id,
            payload.updateContactTagDto
        );
    }

    @MessagePattern('orders.contactTags.remove')
    remove(@Payload() payload: { id: string }) {
        return this.contactTagsService.remove(payload.id);
    }
}
