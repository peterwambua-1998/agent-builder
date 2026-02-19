import { Controller } from '@nestjs/common';
import { AIGlobalSettingsService } from './ai-global-settings.service';
import { MessagePattern, Payload } from '@nestjs/microservices';
import {
    CreateAIGlobalSettingsDto,
    UpdateAIGlobalSettingsDto,
    AIGlobalSettingsResponseDto
} from './dto/ai-global-settings.dto';

@Controller()
export class AIGlobalSettingsController {
    constructor(
        private readonly aiGlobalSettingsService: AIGlobalSettingsService
    ) {}

    @MessagePattern('ai-global-settings.findByAgentId')
    async findByAgentId(
        @Payload() data: { agentId: string }
    ): Promise<AIGlobalSettingsResponseDto | null> {
        let res = await this.aiGlobalSettingsService.findByAgentId(
            data.agentId
        );
        return res;
    }

    @MessagePattern('ai-global-settings.findOne')
    async findOne(
        @Payload() data: { id: string }
    ): Promise<AIGlobalSettingsResponseDto> {
        return this.aiGlobalSettingsService.findOne(data.id);
    }

    @MessagePattern('ai-global-settings.create')
    async create(
        @Payload() createAIGlobalSettingsDto: CreateAIGlobalSettingsDto
    ): Promise<AIGlobalSettingsResponseDto> {
        return this.aiGlobalSettingsService.create(createAIGlobalSettingsDto);
    }

    @MessagePattern('ai-global-settings.update')
    async update(
        @Payload()
        data: {
            id: string;
            updateAIGlobalSettingsDto: UpdateAIGlobalSettingsDto;
        }
    ): Promise<AIGlobalSettingsResponseDto> {
        return this.aiGlobalSettingsService.update(
            data.id,
            data.updateAIGlobalSettingsDto
        );
    }

    @MessagePattern('ai-global-settings.updateByAgentId')
    async updateByAgentId(
        @Payload() data: { agentId: string; updateAIGlobalSettingsDto: any }
    ): Promise<AIGlobalSettingsResponseDto> {
        return this.aiGlobalSettingsService.updateByAgentId(
            data.agentId,
            data.updateAIGlobalSettingsDto
        );
    }

    @MessagePattern('ai-global-settings.remove')
    async remove(
        @Payload() data: { id: string }
    ): Promise<{ deleted: boolean }> {
        return this.aiGlobalSettingsService.remove(data.id);
    }
}
