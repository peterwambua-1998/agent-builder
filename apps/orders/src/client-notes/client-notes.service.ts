import {
    Injectable,
    NotFoundException,
    ForbiddenException
} from '@nestjs/common';
import { CreateClientNoteDto } from './dto/create-client-note.dto';
import { UpdateClientNoteDto } from './dto/update-client-note.dto';
import { InjectModel } from '@nestjs/sequelize';
import { ClientNote } from './client-notes.model';
import { Client } from '../clients/clients.model';

@Injectable()
export class ClientNotesService {
    constructor(
        @InjectModel(ClientNote)
        private clientNoteModel: typeof ClientNote,
        @InjectModel(Client)
        private clientModel: typeof Client
    ) {}

    async create(
        createClientNoteDto: Partial<CreateClientNoteDto>,
        userId: string
    ) {
        try {
            // Verify the client belongs to the user
            const client = await this.clientModel.findOne({
                where: {
                    id: createClientNoteDto.clientId,
                    userId
                }
            });

            if (!client) {
                throw new ForbiddenException(
                    'Client not found or access denied'
                );
            }

            return await this.clientNoteModel.create(createClientNoteDto);
        } catch (error) {
            console.log(error.message);
            throw error;
        }
    }

    async findAll(userId: string, clientId: string) {
        try {
            return await this.clientNoteModel.findAll({
                where: { clientId },
                order: [['createdAt', 'DESC']]
            });
        } catch (error) {
            console.log(error.message);
            throw error;
        }
    }

    async findOne(id: string, userId: string) {
        try {
            const note = await this.clientNoteModel.findOne({
                where: { id },
                include: [
                    {
                        model: Client,
                        where: { userId }
                    }
                ]
            });

            if (!note) {
                throw new NotFoundException('Note not found or access denied');
            }

            return note;
        } catch (error) {
            console.log(error.message);
            throw error;
        }
    }

    async update(
        id: string,
        updateClientNoteDto: Partial<UpdateClientNoteDto>,
        userId: string
    ) {
        try {
            // First check if the note exists and user has access
            await this.findOne(id, userId);

            const [updated, [updatedNote]] = await this.clientNoteModel.update(
                updateClientNoteDto,
                {
                    where: { id },
                    returning: true
                }
            );

            return updatedNote;
        } catch (error) {
            console.log(error.message);
            throw error;
        }
    }

    async remove(id: string, userId: string) {
        try {
            // First check if the note exists and user has access
            await this.findOne(id, userId);

            await this.clientNoteModel.destroy({
                where: { id }
            });

            return { message: 'Note deleted successfully' };
        } catch (error) {
            console.log(error.message);
            throw error;
        }
    }
}
