import { Controller } from '@nestjs/common';
import { AiInstructionsService } from './ai-instructions.service';
import { MessagePattern, Payload } from '@nestjs/microservices';
import {
    CreateAiInstructionsDto,
    UpdateAiInstructionsDto,
    AiInstructionsResponseDto
} from './dto/ai-instructions.dto';

@Controller()
export class AiInstructionsController {
    constructor(
        private readonly aiInstructionsService: AiInstructionsService
    ) {}

    @MessagePattern('ai-instructions.findAll')
    async findAll(
        @Payload() data: { agentId: string }
    ): Promise<AiInstructionsResponseDto[]> {
        return this.aiInstructionsService.findAll(data.agentId);
    }

    @MessagePattern('ai-instructions.findOne')
    async findOne(
        @Payload() data: { id: string }
    ): Promise<AiInstructionsResponseDto> {
        return this.aiInstructionsService.findOne(data.id);
    }

    @MessagePattern('ai-instructions.create')
    async create(
        @Payload() createAiInstructionsDto: any
    ): Promise<AiInstructionsResponseDto> {
        return this.aiInstructionsService.create(createAiInstructionsDto);
    }

    @MessagePattern('ai-instructions.update')
    async update(
        @Payload() data: { id: string; updateAiInstructionsDto: any }
    ): Promise<AiInstructionsResponseDto> {
        console.log('payload', data.updateAiInstructionsDto);

        return this.aiInstructionsService.update(
            data.id,
            data.updateAiInstructionsDto
        );
    }

    @MessagePattern('ai-instructions.remove')
    async remove(
        @Payload() data: { id: string }
    ): Promise<{ deleted: boolean }> {
        return this.aiInstructionsService.remove(data.id);
    }
}
