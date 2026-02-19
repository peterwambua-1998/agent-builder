import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { FlowBuilderService } from './flow-builder.service';

@Controller('flow-builder')
export class FlowBuilderController {
    constructor(private readonly flowBuilderService: FlowBuilderService) {}

    @MessagePattern('save_flow')
    async saveFlow(@Payload() saveFlowDto: any) {
        return this.flowBuilderService.saveFlow(saveFlowDto);
    }

    @MessagePattern('save_node_file')
    async saveNodeFile(@Payload() file: Express.Multer.File) {
        return this.flowBuilderService.saveNodeFile(file);
    }

    @MessagePattern('get_flow')
    async getFlow(@Payload() data: { agentId: string }) {
        return this.flowBuilderService.getFlow(data.agentId);
    }

    @MessagePattern('save_ai_config')
    async saveAIConfig(@Payload() saveAIConfigDto: any) {
        return this.flowBuilderService.saveAIConfig(saveAIConfigDto);
    }

    @MessagePattern('get_current_node_and_index')
    async getCurrentNodeAndIndex(
        @Payload() data: { agentId: string; convoId: string }
    ) {
        return this.flowBuilderService.getCurrentNodeAndIndex(
            data.agentId,
            data.convoId
        );
    }

    @MessagePattern('save_current_node_and_index')
    async saveCurrentNodeAndIndex(@Payload() dto: any) {
        return this.flowBuilderService.saveCurrentNodeAndIndex(dto);
    }

    @MessagePattern('delete_current_node_index')
    async deleteCurrentNodeIndex(@Payload() dto: any) {
        return this.flowBuilderService.deleteCurrentNodeIndex(dto);
    }

    @MessagePattern('enhance_bot_text')
    async enhanceBotText(@Payload() dto: any) {
        return this.flowBuilderService.enhanceBotText(dto);
    }

    @MessagePattern('save_bot_message_delay')
    async saveBotMessageDelay(@Payload() dto: any) {
        return this.flowBuilderService.saveBotMessageDelay(dto);
    }
}
