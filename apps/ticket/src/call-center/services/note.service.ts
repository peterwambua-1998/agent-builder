import { Injectable, NotFoundException } from '@nestjs/common';
import { Note } from '../models/note.model';
import { CreateNoteDto, UpdateNoteDto } from '../dto/create-note.dto';
import { InjectModel } from '@nestjs/sequelize';
import { Call } from '../models/call.model';

@Injectable()
export class NoteService {
    constructor(
        @InjectModel(Note)
        private readonly noteModel: typeof Note,

        @InjectModel(Call)
        private readonly callModel: typeof Call
    ) {}

    // Create a new note
    async createNote(
        createNoteDto: CreateNoteDto,
        userId: string,
        projectId: string,
        createdBy: string
    ): Promise<Note> {
        // Verify call exists
        const call = await this.callModel.findByPk(createNoteDto.callId);
        if (!call) {
            throw new NotFoundException(
                `Call with ID ${createNoteDto.callId} not found`
            );
        }

        const note = await this.noteModel.create({
            ...createNoteDto,
            userId,
            projectId,
            createdBy
        });

        return note;
    }

    // Get all notes for a call
    async getNotesByCall(
        callId: string,
        userId: string,
        projectId: string
    ): Promise<Note[]> {
        const notes = await this.noteModel.findAll({
            where: {
                callId,
                userId,
                projectId
            },
            order: [
                ['isPinned', 'DESC'],
                ['createdAt', 'DESC']
            ]
        });

        return notes;
    }

    // Get a single note by ID
    async getNoteById(
        noteId: string,
        userId: string,
        projectId: string
    ): Promise<Note> {
        const note = await this.noteModel.findOne({
            where: {
                id: noteId,
                userId,
                projectId
            },
            include: [
                {
                    model: Call,
                    attributes: [
                        'id',
                        'phoneNumber',
                        'direction',
                        'status',
                        'duration'
                    ]
                }
            ]
        });

        if (!note) {
            throw new NotFoundException(`Note with ID ${noteId} not found`);
        }

        return note;
    }

    // Update a note
    async updateNote(
        noteId: string,
        updateNoteDto: UpdateNoteDto,
        userId: string,
        projectId: string,
        updatedBy: string
    ): Promise<Note> {
        const note = await this.getNoteById(noteId, userId, projectId);

        await note.update({
            ...updateNoteDto,
            updatedBy
        });

        return note;
    }

    // Delete a note
    async deleteNote(
        noteId: string,
        userId: string,
        projectId: string
    ): Promise<void> {
        const note = await this.getNoteById(noteId, userId, projectId);
        await note.destroy();
    }

    // Get all notes for a user/project
    async getAllNotes(
        userId: string,
        projectId: string,
        limit = 50,
        offset = 0
    ): Promise<{ notes: Note[]; total: number }> {
        const { count, rows } = await this.noteModel.findAndCountAll({
            where: {
                userId,
                projectId
            },
            include: [
                {
                    model: Call,
                    attributes: ['id', 'phoneNumber', 'direction', 'status']
                }
            ],
            order: [
                ['isPinned', 'DESC'],
                ['createdAt', 'DESC']
            ],
            limit,
            offset
        });

        return { notes: rows, total: count };
    }

    // Search notes by content
    async searchNotes(
        query: string,
        userId: string,
        projectId: string
    ): Promise<Note[]> {
        const notes = await this.noteModel.findAll({
            where: {
                userId,
                projectId
            },
            include: [
                {
                    model: Call,
                    attributes: ['id', 'phoneNumber', 'direction', 'status']
                }
            ]
        });

        // Filter notes by content matching
        return notes.filter((note) =>
            note.content.toLowerCase().includes(query.toLowerCase())
        );
    }

    // Pin/Unpin a note
    async togglePinNote(
        noteId: string,
        userId: string,
        projectId: string
    ): Promise<Note> {
        const note = await this.getNoteById(noteId, userId, projectId);
        await note.update({ isPinned: !note.isPinned });
        return note;
    }

    // Get notes by category
    async getNotesByCategory(
        category: string,
        userId: string,
        projectId: string
    ): Promise<Note[]> {
        const notes = await this.noteModel.findAll({
            where: {
                category,
                userId,
                projectId
            },
            order: [
                ['isPinned', 'DESC'],
                ['createdAt', 'DESC']
            ]
        });

        return notes;
    }
}
