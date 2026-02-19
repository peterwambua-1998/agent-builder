import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { AiInstructions } from './models/ai-instructions.model';
import {
    CreateAiInstructionsDto,
    UpdateAiInstructionsDto,
    AiInstructionsResponseDto
} from './dto/ai-instructions.dto';

@Injectable()
export class AiInstructionsService {
    constructor(
        @InjectModel(AiInstructions)
        private aiInstructionsModel: typeof AiInstructions
    ) {}

    async findAll(agentId: string): Promise<AiInstructionsResponseDto[]> {
        const instructions = await this.aiInstructionsModel.findAll({
            where: { agentId },
            order: [['createdAt', 'DESC']]
        });
        return instructions.map((instruction) =>
            this.toResponseDto(instruction)
        );
    }

    async findOne(id: string): Promise<AiInstructionsResponseDto> {
        const instruction = await this.aiInstructionsModel.findByPk(id);
        if (!instruction) {
            throw new NotFoundException(
                `AI Instruction with ID ${id} not found`
            );
        }
        return this.toResponseDto(instruction);
    }

    async create(createAiInstructionsDto: any): Promise<any> {
        try {
            const instruction = await this.aiInstructionsModel.create(
                createAiInstructionsDto
            );
            return this.toResponseDto(instruction);
        } catch (error) {
            console.log(error);
            throw error;
        }
    }

    async update(
        id: string,
        updateAiInstructionsDto: any
    ): Promise<AiInstructionsResponseDto> {
        const [updateCount, instructions] =
            await this.aiInstructionsModel.update(updateAiInstructionsDto, {
                where: { id },
                returning: true
            });

        if (updateCount === 0) {
            throw new NotFoundException(
                `AI Instruction with ID ${id} not found`
            );
        }

        return this.toResponseDto(instructions[0]);
    }

    async remove(id: string): Promise<{ deleted: boolean }> {
        const deleted = await this.aiInstructionsModel.destroy({
            where: { id }
        });

        if (deleted === 0) {
            throw new NotFoundException(
                `AI Instruction with ID ${id} not found`
            );
        }
        return { deleted: true };
    }

    private toResponseDto(
        instruction: AiInstructions
    ): AiInstructionsResponseDto {
        return {
            id: instruction.id,
            agentId: instruction.agentId,
            instruction: instruction.instruction,
            createdAt: instruction.createdAt,
            updatedAt: instruction.updatedAt
        };
    }
}
