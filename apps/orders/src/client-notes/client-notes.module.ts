import { Module } from '@nestjs/common';
import { ClientNotesService } from './client-notes.service';
import { ClientNotesController } from './client-notes.controller';
import { SequelizeModule } from '@nestjs/sequelize';
import { ClientNote } from './client-notes.model';
import { Client } from '../clients/clients.model';

@Module({
    imports: [SequelizeModule.forFeature([ClientNote, Client])],
    controllers: [ClientNotesController],
    providers: [ClientNotesService]
})
export class ClientNotesModule {}
