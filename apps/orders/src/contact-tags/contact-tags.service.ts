import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateContactTagDto } from './dto/create-contact-tag.dto';
import { UpdateContactTagDto } from './dto/update-contact-tag.dto';
import { InjectModel } from '@nestjs/sequelize';
import { ContactTag } from './contact-tags.model';
import { Tag } from '../tags/tags.model';
import { Contact } from '../contacts/contacts.model';

@Injectable()
export class ContactTagsService {
    constructor(
        @InjectModel(ContactTag)
        private contactTagModel: typeof ContactTag,
        @InjectModel(Tag)
        private tagModel: typeof Tag,
        @InjectModel(Contact)
        private contactModel: typeof Contact
    ) {}

    create(createContactTagDto: Partial<CreateContactTagDto>) {
        try {
            return this.contactTagModel.create(createContactTagDto);
        } catch (error) {
            console.log(error.message);
        }
    }

    findAll() {
        try {
            return this.contactTagModel.findAll();
        } catch (error) {
            console.log(error.message);
        }
    }

    async findOne(id: string) {
        try {
            const tag = await this.tagModel.findByPk(id);

            if (!tag) {
                throw new NotFoundException('tag not found');
            }

            const contacts = await this.contactModel.findAll({
                include: [
                    {
                        model: Tag,
                        where: { id },
                        through: { attributes: [] }
                    }
                ]
            });

            return contacts;
        } catch (error) {
            console.log(error.message);
        }
    }

    update(id: string, updateContactTagDto: Partial<UpdateContactTagDto>) {
        try {
            return this.contactTagModel.update(updateContactTagDto, {
                where: {
                    id: id
                }
            });
        } catch (error) {
            console.log(error.message);
        }
    }

    remove(id: string) {
        try {
            return this.contactTagModel.destroy({
                where: {
                    id: id
                }
            });
        } catch (error) {
            console.log(error.message);
        }
    }
}
