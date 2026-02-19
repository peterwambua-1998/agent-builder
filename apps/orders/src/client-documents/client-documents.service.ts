import {
    Injectable,
    NotFoundException,
    ForbiddenException
} from '@nestjs/common';
import { CreateClientDocumentDto } from './dto/create-client-document.dto';
import { UpdateClientDocumentDto } from './dto/update-client-document.dto';
import { InjectModel } from '@nestjs/sequelize';
import { ClientDocument } from './client-documents.model';
import { Client } from '../clients/clients.model';

@Injectable()
export class ClientDocumentsService {
    constructor(
        @InjectModel(ClientDocument)
        private clientDocumentModel: typeof ClientDocument,
        @InjectModel(Client)
        private clientModel: typeof Client
    ) {}

    async create(
        createClientDocumentDto: Partial<CreateClientDocumentDto>,
        userId: string
    ) {
        try {
            // Verify the client belongs to the user
            const client = await this.clientModel.findOne({
                where: {
                    id: createClientDocumentDto.clientId,
                    userId
                }
            });

            if (!client) {
                throw new ForbiddenException(
                    'Client not found or access denied'
                );
            }

            return await this.clientDocumentModel.create(
                createClientDocumentDto
            );
        } catch (error) {
            console.log(error.message);
            throw error;
        }
    }

    async findAll(userId: string, clientId: string) {
        try {
            return await this.clientDocumentModel.findAll({
                include: [
                    {
                        model: Client,
                        where: { userId, clientId },
                        attributes: []
                    }
                ]
            });
        } catch (error) {
            console.log(error.message);
            throw error;
        }
    }

    async findOne(id: string, userId: string) {
        try {
            const document = await this.clientDocumentModel.findOne({
                where: { id },
                include: [
                    {
                        model: Client,
                        where: { userId }
                    }
                ]
            });

            if (!document) {
                throw new NotFoundException(
                    'Document not found or access denied'
                );
            }

            return document;
        } catch (error) {
            console.log(error.message);
            throw error;
        }
    }

    async update(
        id: string,
        updateClientDocumentDto: Partial<UpdateClientDocumentDto>,
        userId: string
    ) {
        try {
            // First check if the document exists and user has access
            await this.findOne(id, userId);

            const [updated, [updatedDocument]] =
                await this.clientDocumentModel.update(updateClientDocumentDto, {
                    where: { id },
                    returning: true
                });

            return updatedDocument;
        } catch (error) {
            console.log(error.message);
            throw error;
        }
    }

    async remove(id: string, userId: string) {
        try {
            // First check if the document exists and user has access
            await this.findOne(id, userId);

            await this.clientDocumentModel.destroy({
                where: { id }
            });

            return { message: 'Document deleted successfully' };
        } catch (error) {
            console.log(error.message);
            throw error;
        }
    }
}
