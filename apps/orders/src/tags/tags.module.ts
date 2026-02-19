import { Module } from '@nestjs/common';
import { TagsService } from './tags.service';
import { TagsController } from './tags.controller';
import { SequelizeModule } from '@nestjs/sequelize';
import { Tag } from './tags.model';
import { ContactTag } from '../contact-tags/contact-tags.model';
import { Contact } from '../contacts/contacts.model';

@Module({
    imports: [SequelizeModule.forFeature([Tag, ContactTag, Contact])],
    controllers: [TagsController],
    providers: [TagsService]
})
export class TagsModule {}
