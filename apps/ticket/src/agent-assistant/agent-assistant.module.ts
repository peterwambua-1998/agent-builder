import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { HttpModule } from '@nestjs/axios';
import { AgentAssistantService } from './agent-assistant.service';
import { AgentAssistantController } from './agent-assistant.controller';
import { Ticket } from '../tickets/models/ticket.model';
import { AIModule } from '../ai/ai.module';
import { TicketAIService } from '../ai/services/ticket-ai.service';

/**
 * Agent Assistant Module
 * Provides AI-powered assistant for support agents
 * Includes response generation, issue diagnosis, similar ticket finding, and recommendations
 */
@Module({
    imports: [SequelizeModule.forFeature([Ticket]), HttpModule],
    controllers: [AgentAssistantController],
    providers: [AgentAssistantService, TicketAIService],
    exports: [AgentAssistantService]
})
export class AgentAssistantModule {}
