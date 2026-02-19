import { Module } from '@nestjs/common';
import { ClientDocumentsService } from './client-documents.service';
import { ClientDocumentsController } from './client-documents.controller';
import { SequelizeModule } from '@nestjs/sequelize';
import { ClientDocument } from './client-documents.model';
import { Client } from '../clients/clients.model';

@Module({
    imports: [SequelizeModule.forFeature([ClientDocument, Client])],
    controllers: [ClientDocumentsController],
    providers: [ClientDocumentsService]
})
export class ClientDocumentsModule {}
