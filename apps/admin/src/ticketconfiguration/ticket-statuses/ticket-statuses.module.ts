import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { TicketStatusesService } from './ticket-statuses.service';
import { TicketStatusesController } from './ticket-statuses.controller';
import { TicketStatus } from './models/ticket-status.model';

@Module({
    imports: [SequelizeModule.forFeature([TicketStatus])],
    controllers: [TicketStatusesController],
    providers: [TicketStatusesService],
    exports: [TicketStatusesService]
})
export class TicketStatusesModule {}
