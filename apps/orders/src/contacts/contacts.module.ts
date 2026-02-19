import { Module } from '@nestjs/common';
import { ContactsService } from './contacts.service';
import { ContactsController } from './contacts.controller';
import { SequelizeModule } from '@nestjs/sequelize';
import { Contact } from './contacts.model';
import { Client } from '../clients/clients.model';
import { Tag } from '../tags/tags.model';
import { ContactTag } from '../contact-tags/contact-tags.model';

@Module({
    imports: [SequelizeModule.forFeature([Contact, Client, Tag, ContactTag])],
    controllers: [ContactsController],
    providers: [ContactsService]
})
export class ContactsModule {}
