import {
  Injectable,
  NotFoundException,
  ForbiddenException
} from '@nestjs/common';
import { CreateContactDto } from './dto/create-contact.dto';
import { UpdateContactDto } from './dto/update-contact.dto';
import { InjectModel } from '@nestjs/sequelize';
import { Contact } from './contacts.model';
import { Client } from '../clients/clients.model';
import { Tag } from '../tags/tags.model';
import { ContactTag } from '../contact-tags/contact-tags.model';
import { Op } from 'sequelize';

@Injectable()
export class ContactsService {
  constructor(
    @InjectModel(Contact)
    private contactModel: typeof Contact,
    @InjectModel(Client)
    private clientModel: typeof Client,
    @InjectModel(ContactTag)
    private contactTagModel: typeof ContactTag
  ) { }

  async create(createContactDto: Partial<CreateContactDto>, userId: string) {
    try {
      const { tagIds, ...contactData } = createContactDto;

      console.log('createContactDto==', createContactDto);

      // Check for existing email
      if (contactData.email) {
        const existingEmailContact = await this.contactModel.findOne({
          where: {
            email: contactData.email,
            projectId: contactData.projectId
          },
        });

        if (existingEmailContact) {
          throw new ForbiddenException('Contact with this email already exists in the project');
        }
      }

      // Check for existing phone
      if (contactData.phone) {
        const existingPhoneContact = await this.contactModel.findOne({
          where: {
            phone: contactData.phone,
            projectId: contactData.projectId
          },
        });

        if (existingPhoneContact) {
          throw new ForbiddenException('Contact with this phone number already exists in the project');
        }
      }

      // Create the contact
      const newContact = await this.contactModel.create({
        ...contactData,
        userId
      });

      // Associate tags if provided
      if (tagIds && tagIds.length > 0) {
        await Promise.all(
          tagIds.map((tagId) =>
            this.contactTagModel.create({
              contactId: newContact.id,
              tagId
            })
          )
        );
      }

      // Fetch the created contact with its associations
      const contact = await this.contactModel.findByPk(newContact.id, {
        include: [
          {
            model: Tag,
            through: { attributes: [] }
          }
        ]
      });

      console.log('contact==', contact);

      return contact;
    } catch (error) {
      console.error('Error creating contact:', error);
      throw error;
    }
  }

  async findAll(
    userId: string,
    projectId: string,
    query: {
      page?: number;
      limit?: number;
      search?: string;
    }
  ) {
    try {
      const { page = 1, limit = 10, search } = query;

      const offset = (page - 1) * limit;

      const where: any = { projectId, userId };


      if (search != undefined) {
        where[Op.or] = [
          { name: { [Op.iLike]: `%${search}%` } },
          { email: { [Op.iLike]: `%${search}%` } },
          { phone: { [Op.iLike]: `%${search}%` } }
        ];
      }

      let { count, rows } = await this.contactModel.findAndCountAll({
        where: where,
        limit: Number.parseInt(limit.toString()),
        offset: Number.parseInt(offset.toString()),
        include: [
          {
            model: Tag,
            through: { attributes: [] }
          }
        ],
        order: [['createdAt', 'DESC']]
      });

      return {
        rows,
        meta: {
          total: count,
          page: Number.parseInt(page.toString()),
          totalPages: Math.ceil(count / limit),
          count: Number.parseInt(limit.toString()),
        }
      }
    } catch (error) {
      console.error('Error finding contacts:', error.message);
      throw error;
    }
  }

  async findOne(id: string, userId: string) {
    try {
      const contact = await this.contactModel.findOne({
        where: { id },
        include: [
          {
            model: Tag,
            through: { attributes: [] }
          }
        ]
      });

      if (!contact) {
        throw new NotFoundException(
          'Contact not found or access denied'
        );
      }

      return contact;
    } catch (error) {
      console.log(error.message);
      throw error;
    }
  }

  async findByEmailOrPhone(projectId: string, email?: string, phone?: string) {
    try {
      if (!email && !phone) return null;

      const whereClause: any = { projectId };
      const orConditions: any = [];

      if (email) orConditions.push({ email });
      if (phone) orConditions.push({ phone });

      if (orConditions.length > 0) {
        whereClause[Op.or] = orConditions;
      }

      return await this.contactModel.findOne({
        where: whereClause,
        include: [
          {
            model: Tag,
            through: { attributes: [] }
          },
          {
            model: Client,
          }
        ]
      });
    } catch (error) {
      console.error('Error finding contact by email or phone:', error);
      throw error;
    }
  }

  async update(contactId: string, updateContactDto: any, userId: string) {
    try {
      // First check if the contact exists and user has access
      await this.findOne(contactId, userId);

      const { tagIds, ...contactData } = updateContactDto;

      // Update contact basic data
      const [updated] = await this.contactModel.update(contactData, {
        where: { id: contactId }
      });

      // Update tags if provided
      if (tagIds !== undefined) {
        // Remove existing tag associations
        await this.contactTagModel.destroy({
          where: { contactId }
        });

        // Add new tag associations
        if (tagIds.length > 0) {
          await Promise.all(
            tagIds.map((tagId) =>
              this.contactTagModel.create({
                contactId,
                tagId
              })
            )
          );
        }
      }

      // Fetch and return the updated contact with tags
      const updatedContact = await this.contactModel.findByPk(contactId, {
        include: [
          {
            model: Tag,
            through: { attributes: [] }
          }
        ]
      });

      return updatedContact;
    } catch (error) {
      console.error('Error updating contact:', error.message);
      throw error;
    }
  }

  async remove(id: string, userId: string) {
    try {
      await this.contactModel.destroy({
        where: { id }
      });

      return { success: true, message: 'Contact deleted successfully' };
    } catch (error) {
      console.error('Error deleting contact:', error.message);
      throw error;
    }
  }

  async getClientContacts(clientId: string) {
    try {
      let contacts = await this.contactModel.findAll({
        where: { clientId }
      });

      return contacts;
    } catch (error) {
      console.log(error);
      throw error;
    }
  }
}
