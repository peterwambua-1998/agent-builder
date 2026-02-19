import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { WorkflowExecutionService } from './workflow-execution.service';
import { ConversationService } from './conversation.service';
import {
    StartExecutionDto,
    CompleteExecutionDto,
    TrackNodeExecutionDto
} from '../dto/workflow-execution.dto';
import {
    SaveMessageDto,
    SaveVariableSnapshotDto,
    GetConversationsFilterDto
} from '../dto/conversation.dto';

@Controller()
export class ConversationController {
    constructor(
        private readonly workflowExecutionService: WorkflowExecutionService,
        private readonly conversationService: ConversationService
    ) {}

    // Execution Management
    @MessagePattern('conversation.start_execution')
    async startExecution(@Payload() dto: StartExecutionDto) {
        return await this.workflowExecutionService.startExecution(dto);
    }

    @MessagePattern('conversation.complete_execution')
    async completeExecution(@Payload() dto: CompleteExecutionDto) {
        return await this.workflowExecutionService.completeExecution(dto);
    }

    @MessagePattern('conversation.track_node')
    async trackNodeExecution(@Payload() dto: TrackNodeExecutionDto) {
        await this.workflowExecutionService.trackNodeExecution(dto);
        return { success: true };
    }

    @MessagePattern('conversation.get_execution')
    async getExecution(@Payload() data: { executionId: string }) {
        return await this.workflowExecutionService.getExecutionById(
            data.executionId
        );
    }

    // Message Management
    @MessagePattern('conversation.save_message')
    async saveMessage(@Payload() dto: SaveMessageDto) {
        return await this.conversationService.saveMessage(dto);
    }

    @MessagePattern('conversation.get_messages')
    async getMessages(@Payload() data: { executionId: string }) {
        return await this.conversationService.getMessagesByExecution(
            data.executionId
        );
    }

    // Variable Management
    @MessagePattern('conversation.save_variable_snapshot')
    async saveVariableSnapshot(@Payload() dto: SaveVariableSnapshotDto) {
        return await this.conversationService.saveVariableSnapshot(dto);
    }

    @MessagePattern('conversation.get_variable_snapshots')
    async getVariableSnapshots(@Payload() data: { executionId: string }) {
        return await this.conversationService.getVariableSnapshots(
            data.executionId
        );
    }

    @MessagePattern('conversation.get_variable_timeline')
    async getVariableTimeline(
        @Payload() data: { executionId: string; variableName: string }
    ) {
        return await this.conversationService.getVariableTimeline(
            data.executionId,
            data.variableName
        );
    }

    // Conversation Retrieval
    @MessagePattern('conversation.get_by_execution')
    async getConversationDetails(@Payload() data: { executionId: string }) {
        return await this.conversationService.getConversationDetails(
            data.executionId
        );
    }

    @MessagePattern('conversation.get_by_agent')
    async getConversationsByAgent(
        @Payload() filters: GetConversationsFilterDto
    ) {
        return await this.workflowExecutionService.getExecutionsByAgent(
            filters
        );
    }

    @MessagePattern('conversation.get_stats')
    async getExecutionStats(
        @Payload() data: { agentId: string; projectId: string }
    ) {
        return await this.workflowExecutionService.getExecutionStats(
            data.agentId,
            data.projectId
        );
    }

    // Export & Delete
    @MessagePattern('conversation.export')
    async exportConversation(
        @Payload() data: { executionId: string; format: 'json' | 'csv' }
    ) {
        return await this.conversationService.exportConversation(
            data.executionId,
            data.format
        );
    }

    @MessagePattern('conversation.delete')
    async deleteConversation(@Payload() data: { executionId: string }) {
        await this.conversationService.deleteConversation(data.executionId);
        return { success: true };
    }
}
