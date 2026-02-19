import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { TicketCategoriesService } from './ticket-categories.service';
import { TicketCategoriesController } from './ticket-categories.controller';
import { TicketCategory } from './models/ticket-category.model';

@Module({
    imports: [SequelizeModule.forFeature([TicketCategory])],
    controllers: [TicketCategoriesController],
    providers: [TicketCategoriesService],
    exports: [TicketCategoriesService]
})
export class TicketCategoriesModule {}
