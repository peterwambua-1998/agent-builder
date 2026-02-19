import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { TicketPrioritiesService } from './ticket-priorities.service';
import { TicketPrioritiesController } from './ticket-priorities.controller';
import { TicketPriority } from './models/ticket-priority.model';

@Module({
    imports: [SequelizeModule.forFeature([TicketPriority])],
    controllers: [TicketPrioritiesController],
    providers: [TicketPrioritiesService],
    exports: [TicketPrioritiesService]
})
export class TicketPrioritiesModule {}
