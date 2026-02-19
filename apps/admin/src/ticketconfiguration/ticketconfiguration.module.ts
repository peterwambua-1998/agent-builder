import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TicketStatusesModule } from './ticket-statuses/ticket-statuses.module';
import { TicketPrioritiesModule } from './ticket-priorities/ticket-priorities.module';
import { TicketCategoriesModule } from './ticket-categories/ticket-categories.module';
import { TicketFieldsModule } from './ticket-fields/ticket-fields.module';
import { DatabaseModule } from '../database/database.module';

@Module({
    imports: [
        ConfigModule.forRoot({ envFilePath: '.env' }),
        DatabaseModule,
        TicketStatusesModule,
        TicketPrioritiesModule,
        TicketCategoriesModule,
        TicketFieldsModule
    ]
})
export class TicketConfigurationModule {}
