import {
    Controller,
    Post,
    Get,
    Body,
    Param,
    UseGuards,
    HttpException,
    HttpStatus
} from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { AgentAssistantService } from './agent-assistant.service';

interface GenerateResponseDto {
    ticketId: string;
    userId: string;
    context?: string;
}

interface DiagnoseIssueDto {
    ticketId: string;
    userId: string;
}

interface FindSimilarTicketsDto {
    ticketId: string;
    limit?: number;
    userId: string;
}

interface RecommendActionsDto {
    ticketId: string;
    agentId: string;
    userId: string;
}

interface ChatDto {
    ticketId: string;
    message: string;
    userId: string;
}

/**
 * Agent Assistant Controller
 * Provides endpoints for agent assistance features
 * Accessible via HTTP (gateway) and TCP (microservice)
 */
@Controller('agent-assistant')
export class AgentAssistantController {
    constructor(private agentAssistantService: AgentAssistantService) {}

    // ===== TCP Message Pattern Handlers =====

    /**
     * TCP: Generate Response
     * Pattern: tickets-service.agent-assistant.generate-response
     */
    @MessagePattern('tickets-service.agent-assistant.generate-response')
    async tcpGenerateResponse(@Payload() payload: GenerateResponseDto) {
        try {
            return await this.agentAssistantService.generateSuggestedResponse(
                payload.ticketId,
                payload.userId,
                payload.context
            );
        } catch (error) {
            throw new Error(
                `Generate response failed: ${error instanceof Error ? error.message : 'Unknown error'}`
            );
        }
    }

    /**
     * TCP: Diagnose Issue
     * Pattern: tickets-service.agent-assistant.diagnose-issue
     */
    @MessagePattern('tickets-service.agent-assistant.diagnose-issue')
    async tcpDiagnoseIssue(@Payload() payload: DiagnoseIssueDto): Promise<any> {
        try {
            return await this.agentAssistantService.diagnoseIssue(
                payload.ticketId,
                payload.userId
            );
        } catch (error) {
            throw new Error(
                `Diagnose issue failed: ${error instanceof Error ? error.message : 'Unknown error'}`
            );
        }
    }

    /**
     * TCP: Find Similar Tickets
     * Pattern: tickets-service.agent-assistant.similar-tickets
     */
    @MessagePattern('tickets-service.agent-assistant.similar-tickets')
    async tcpFindSimilarTickets(
        @Payload() payload: FindSimilarTicketsDto
    ): Promise<any> {
        try {
            console.log('payload', payload)
            return await this.agentAssistantService.findSimilarTickets(
                payload.ticketId,
                payload.limit || 5,
                payload.userId
            );
        } catch (error) {
            throw new Error(
                `Find similar tickets failed: ${error instanceof Error ? error.message : 'Unknown error'}`
            );
        }
    }

    /**
     * TCP: Recommend Actions
     * Pattern: tickets-service.agent-assistant.recommend-actions
     */
    @MessagePattern('tickets-service.agent-assistant.recommend-actions')
    async tcpRecommendActions(
        @Payload() payload: RecommendActionsDto
    ): Promise<any> {
        try {
            return await this.agentAssistantService.recommendActions(
                payload.ticketId,
                payload.userId
            );
        } catch (error) {
            throw new Error(
                `Recommend actions failed: ${error instanceof Error ? error.message : 'Unknown error'}`
            );
        }
    }

    /**
     * TCP: Chat
     * Pattern: tickets-service.agent-assistant.chat
     */
    @MessagePattern('tickets-service.agent-assistant.chat')
    async tcpChat(@Payload() payload: ChatDto) {
        try {
            return await this.agentAssistantService.chat(
                payload.ticketId,
                payload.message,
                payload.userId
            );
        } catch (error) {
            throw new Error(
                `Chat failed: ${error instanceof Error ? error.message : 'Unknown error'}`
            );
        }
    }
}
