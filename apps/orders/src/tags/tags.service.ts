import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateTagDto } from './dto/create-tag.dto';
import { UpdateTagDto } from './dto/update-tag.dto';
import { InjectModel } from '@nestjs/sequelize';
import { Tag } from './tags.model';
import { ContactTag } from '../contact-tags/contact-tags.model';
import { Contact } from '../contacts/contacts.model';

@Injectable()
export class TagsService {
    constructor(
        @InjectModel(Tag)
        private tagModel: typeof Tag,
        @InjectModel(ContactTag)
        private contactTagModel: typeof ContactTag,
        @InjectModel(Contact)
        private contactModel: typeof Contact
    ) {}

    async create(createTagDto: Partial<CreateTagDto>) {
        try {
            if (createTagDto.contactId) {
                const contact = await this.contactModel.findByPk(
                    createTagDto.contactId
                );
                const tag = await this.tagModel.create(createTagDto);
                if (contact) {
                    const [contactTag, created] =
                        await this.contactTagModel.findOrBuild({
                            where: { contactId: contact.id },
                            defaults: {
                                contactId: contact.id,
                                tagId: tag.id
                            }
                        });

                    if (created) {
                        await contactTag.save();
                    }

                    return await this.findAll(tag.projectId);
                } else {
                    throw new NotFoundException('Contact not found');
                }
            } else {
                const tag = await this.tagModel.create(createTagDto);
                return await this.findAll(tag.projectId);
            }
        } catch (error) {
            console.log(error.message);
        }
    }

    async findAll(projectId: string) {
        try {
            return await this.tagModel.findAll({
                where: { projectId }
            });
        } catch (error) {
            console.log(error.message);
        }
    }

    async findOne(id: string) {
        try {
            const client = await this.tagModel.findByPk(id);

            if (!client) {
                throw new NotFoundException('Client not found');
            } else {
                return client;
            }
        } catch (error) {
            console.log(error.message);
        }
    }

    async update(id: string, updateTagDto: Partial<UpdateTagDto>) {
        try {
            let tag = await this.findOne(id);
            if (!tag) {
                throw new NotFoundException('Tag not found');
            }
            await this.tagModel.update(updateTagDto, {
                where: {
                    id: id
                }
            });
            return this.findAll(tag.projectId);
        } catch (error) {
            console.log(error.message);
        }
    }

    async remove(id: string) {
        try {
            await this.tagModel.destroy({
                where: {
                    id: id
                }
            });
        } catch (error) {
            console.log(error.message);
        }
    }
}
