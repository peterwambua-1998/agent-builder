import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { TicketFieldsService } from './ticket-fields.service';
import { TicketFieldsController } from './ticket-fields.controller';
import { TicketField } from './models/ticket-field.model';

@Module({
    imports: [SequelizeModule.forFeature([TicketField])],
    controllers: [TicketFieldsController],
    providers: [TicketFieldsService],
    exports: [TicketFieldsService]
})
export class TicketFieldsModule {}
