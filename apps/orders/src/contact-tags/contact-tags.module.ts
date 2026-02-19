import { Module } from '@nestjs/common';
import { ContactTagsService } from './contact-tags.service';
import { ContactTagsController } from './contact-tags.controller';
import { SequelizeModule } from '@nestjs/sequelize';
import { ContactTag } from './contact-tags.model';
import { Tag } from '../tags/tags.model';
import { Contact } from '../contacts/contacts.model';

@Module({
    imports: [SequelizeModule.forFeature([ContactTag, Tag, Contact])],
    controllers: [ContactTagsController],
    providers: [ContactTagsService]
})
export class ContactTagsModule {}
