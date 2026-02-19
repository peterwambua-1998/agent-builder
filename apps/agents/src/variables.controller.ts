import { Controller } from '@nestjs/common';
import { VariablesService } from './variables.service';
import { MessagePattern, Payload } from '@nestjs/microservices';
import {
    CreateVariableDto,
    UpdateVariableDto,
    VariableResponseDto
} from './dto/variable.dto';

@Controller()
export class VariablesController {
    constructor(private readonly variablesService: VariablesService) {}

    @MessagePattern('variables.findAll')
    async findAll(
        @Payload() data: { agentId: string }
    ): Promise<VariableResponseDto[]> {
        return this.variablesService.findAll(data.agentId);
    }

    @MessagePattern('variables.findOne')
    async findOne(
        @Payload() data: { id: string }
    ): Promise<VariableResponseDto> {
        return this.variablesService.findOne(data.id);
    }

    @MessagePattern('variables.create')
    async create(
        @Payload() createVariableDto: any
    ): Promise<VariableResponseDto> {
        return this.variablesService.create(createVariableDto);
    }

    @MessagePattern('variables.update')
    async update(
        @Payload() data: { id: string; updateVariableDto: any }
    ): Promise<VariableResponseDto> {
        return this.variablesService.update(data.id, data.updateVariableDto);
    }

    @MessagePattern('variables.remove')
    async remove(
        @Payload() data: { id: string }
    ): Promise<{ deleted: boolean }> {
        return this.variablesService.remove(data.id);
    }
}
