import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Variable } from './models/variable.model';
import {
    CreateVariableDto,
    UpdateVariableDto,
    VariableResponseDto
} from './dto/variable.dto';

@Injectable()
export class VariablesService {
    constructor(
        @InjectModel(Variable)
        private variableModel: typeof Variable
    ) {}

    async findAll(agentId: string): Promise<VariableResponseDto[]> {
        const variables = await this.variableModel.findAll({
            where: { agentId },
            order: [['createdAt', 'DESC']]
        });
        return variables.map((variable) => this.toResponseDto(variable));
    }

    async findOne(id: string): Promise<VariableResponseDto> {
        const variable = await this.variableModel.findByPk(id);
        if (!variable) {
            throw new NotFoundException(`Variable with ID ${id} not found`);
        }
        return this.toResponseDto(variable);
    }

    async create(createVariableDto: any): Promise<VariableResponseDto> {
        const variable = await this.variableModel.create(createVariableDto);
        return this.toResponseDto(variable);
    }

    async update(
        id: string,
        updateVariableDto: any
    ): Promise<VariableResponseDto> {
        const [updateCount, variables] = await this.variableModel.update(
            updateVariableDto,
            {
                where: { id },
                returning: true
            }
        );

        if (updateCount === 0) {
            throw new NotFoundException(`Variable with ID ${id} not found`);
        }

        return this.toResponseDto(variables[0]);
    }

    async remove(id: string): Promise<{ deleted: boolean }> {
        const deleted = await this.variableModel.destroy({
            where: { id }
        });

        if (deleted === 0) {
            throw new NotFoundException(`Variable with ID ${id} not found`);
        }
        return { deleted: true };
    }

    private toResponseDto(variable: Variable): VariableResponseDto {
        return {
            id: variable.id,
            agentId: variable.agentId,
            name: variable.name,
            type: variable.type,
            description: variable.description,
            createdAt: variable.createdAt,
            updatedAt: variable.updatedAt
        };
    }
}
