import { Controller } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';
import { NoteService } from '../services/note.service';

@Controller()
export class NoteController {
    constructor(private readonly noteService: NoteService) {}

    @MessagePattern('note.create')
    async createNote(payload: any) {
        return this.noteService.createNote(
            payload.createNoteDto,
            payload.userId,
            payload.projectId,
            payload.createdBy
        );
    }

    @MessagePattern('note.getByCall')
    async getNotesByCall(payload: any) {
        return this.noteService.getNotesByCall(
            payload.callId,
            payload.userId,
            payload.projectId
        );
    }

    @MessagePattern('note.getById')
    async getNoteById(payload: any) {
        return this.noteService.getNoteById(
            payload.noteId,
            payload.userId,
            payload.projectId
        );
    }

    @MessagePattern('note.update')
    async updateNote(payload: any) {
        return this.noteService.updateNote(
            payload.noteId,
            payload.updateNoteDto,
            payload.userId,
            payload.projectId,
            payload.updatedBy
        );
    }

    @MessagePattern('note.delete')
    async deleteNote(payload: any) {
        return this.noteService.deleteNote(
            payload.noteId,
            payload.userId,
            payload.projectId
        );
    }

    @MessagePattern('note.getAll')
    async getAllNotes(payload: any) {
        return this.noteService.getAllNotes(
            payload.userId,
            payload.projectId,
            payload.limit,
            payload.offset
        );
    }

    @MessagePattern('note.search')
    async searchNotes(payload: any) {
        return this.noteService.searchNotes(
            payload.query,
            payload.userId,
            payload.projectId
        );
    }

    @MessagePattern('note.togglePin')
    async togglePinNote(payload: any) {
        return this.noteService.togglePinNote(
            payload.noteId,
            payload.userId,
            payload.projectId
        );
    }

    @MessagePattern('note.getByCategory')
    async getNotesByCategory(payload: any) {
        return this.noteService.getNotesByCategory(
            payload.category,
            payload.userId,
            payload.projectId
        );
    }
}
