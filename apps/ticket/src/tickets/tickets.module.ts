import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { Transport, ClientsModule } from '@nestjs/microservices';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TicketsService } from './service/tickets.service';
import { TicketsController } from './controller/tickets.controller';
import { Ticket } from './models/ticket.model';
import { BullModule } from '@nestjs/bullmq';
import { TicketsProducerService } from './tickets.producer.service';
import { TicketsProcessor } from './tickets.processor';
import { DatabaseModule } from '../database/database.module';
import { ChannelModule } from '../channel/channel.module';
import { RoutingModule } from '../routing/routing.module';
import { SLAModule } from '../sla/sla.module';

import { TicketFeedback } from './models/ticket-feedback.model';
import { TicketResponse } from './models/ticket-response.model';
import { TicketFeedbackService } from './service/ticket-feedback.service';
import { TicketResponseService } from './service/ticket-response.service';
import { TicketFeedbackController } from './controller/ticket-feedback.controller';
import { TicketResponseController } from './controller/ticket-response.controller';
import { TicketAgentNotesController } from './controller/ticket-agent-notes.controller';
import { AgentNotesService, EmailService } from './service';
import { AgentNote } from './models';
import { TicketAgentService } from './service/mcpClient';
import { TicketPromptController } from './controller/ticket-prompt.controller';
import { TicketPrompt } from './models/ticket-prompts.model';
import { TicketPromptService } from './service/ticket-prompt.service';
import { PostgresPoolProvider } from './postgresPool'

@Module({
    imports: [
        SequelizeModule.forFeature([
            Ticket,
            TicketFeedback,
            TicketResponse,
            AgentNote,
            TicketPrompt
        ]),

        DatabaseModule,
        ChannelModule,
        RoutingModule,
        SLAModule,
        ConfigModule, // make sure ConfigModule is imported
        ClientsModule.registerAsync([
            {
                name: 'ADMIN_SERVICE',
                useFactory: () => ({
                    transport: Transport.TCP,
                    options: { host: 'localhost', port: 3012 },
                }),
            },
            {
                name: 'INTEGRATIONS_SERVICE',
                useFactory: () => ({
                    transport: Transport.TCP,
                    options: {
                        host: 'localhost',
                        port: 3008, // ensure number
                    },
                }),
            },
        ]),
    ],
    controllers: [
        TicketsController,
        TicketFeedbackController,
        TicketResponseController,
        TicketAgentNotesController,
        TicketPromptController
    ],
    providers: [
        TicketsService,
        TicketFeedbackService,
        TicketResponseService,
        AgentNotesService,
        EmailService,
        TicketAgentService,
        TicketPromptService,
        PostgresPoolProvider,
    ]
})
export class TicketsModule { }
