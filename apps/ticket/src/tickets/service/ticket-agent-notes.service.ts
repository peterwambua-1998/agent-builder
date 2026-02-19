import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { AgentNote } from '../models';

@Injectable()
export class AgentNotesService {
    private readonly logger = new Logger(AgentNotesService.name);

    constructor(
        @InjectModel(AgentNote)
        private readonly agentNoteModel: typeof AgentNote
    ) {}

    // 🟢 Create a new note
    async createNote(ticketId: string, agentId: string, note: string) {
        try {
            const newNote = await this.agentNoteModel.create({
                ticketId,
                agentId,
                note
            });
            this.logger.log(
                `Agent ${agentId} added a note for Ticket ${ticketId}`
            );
            return newNote;
        } catch (error) {
            this.logger.error(
                `Failed to create note for Ticket ${ticketId}`,
                error.stack
            );
            throw new Error(
                'Unable to create agent note. Please try again later.'
            );
        }
    }

    // 🟡 Get all notes for a ticket
    async getNotesByTicket(ticketId: string) {
        try {
            const notes = await this.agentNoteModel.findAll({
                where: { ticketId },
                order: [['createdAt', 'DESC']]
            });
            this.logger.log(
                `Fetched ${notes.length} notes for Ticket ${ticketId}`
            );
            return notes;
        } catch (error) {
            this.logger.error(
                `Failed to fetch notes for Ticket ${ticketId}`,
                error.stack
            );
            throw new Error('Unable to retrieve notes for this ticket.');
        }
    }

    // 🔵 Update a note
    async updateNote(id: string, agentId: string, updatedText: string) {
        try {
            const note = await this.agentNoteModel.findOne({
                where: { id, agentId }
            });
            if (!note) {
                this.logger.warn(
                    `Agent ${agentId} tried to update a non-existent note (${id})`
                );
                throw new Error('Note not found or access denied.');
            }

            note.note = updatedText;
            await note.save();
            this.logger.log(`Agent ${agentId} updated note ${id}`);
            return note;
        } catch (error) {
            this.logger.error(`Failed to update note ${id}`, error.stack);
            throw new Error('Unable to update note.');
        }
    }

    // 🔴 Delete a note
    async deleteNote(id: string, agentId: string) {
        try {
            const note = await this.agentNoteModel.findOne({
                where: { id, agentId }
            });
            if (!note) {
                this.logger.warn(
                    `Agent ${agentId} attempted to delete note ${id} without access`
                );
                throw new Error('Note not found or access denied.');
            }

            await note.destroy();
            this.logger.log(`Agent ${agentId} deleted note ${id}`);
            return { message: 'Note deleted successfully' };
        } catch (error) {
            this.logger.error(`Failed to delete note ${id}`, error.stack);
            throw new Error('Unable to delete note. Please try again.');
        }
    }

    // 🟣 Get all notes (optionally paginated and filtered)
    async findAll(options?: {
        page?: number;
        limit?: number;
        filters?: Partial<{ ticketId: string; agentId: string }>;
    }) {
        try {
            const page = options?.page || 1;
            const limit = options?.limit || 20;
            const offset = (page - 1) * limit;

            const where = options?.filters || {};

            const { rows, count } = await this.agentNoteModel.findAndCountAll({
                where,
                order: [['createdAt', 'DESC']],
                limit,
                offset
            });

            this.logger.log(`Fetched ${rows.length} notes (page ${page})`);
            return {
                data: rows,
                total: count,
                page,
                limit,
                totalPages: Math.ceil(count / limit)
            };
        } catch (error) {
            this.logger.error('Failed to fetch all notes', error.stack);
            throw new Error('Unable to retrieve notes.');
        }
    }
}
