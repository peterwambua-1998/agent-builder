// skill-types.controller.ts
import { Controller, UseGuards } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';
import { SkillTypesService } from './skill-types.service';
import type { CreateSkillTypeDto } from './dto/create-skill-type.dto';
import type { UpdateSkillTypeDto } from './dto/update-skill-type.dto';

@Controller()
export class SkillTypesController {
    constructor(private readonly skillTypesService: SkillTypesService) {}

    @MessagePattern('skillmanagement.skillTypes.create')
    async create(payload: { userId: string } & CreateSkillTypeDto) {
        const { userId, ...createSkillTypeDto } = payload;
        return this.skillTypesService.create(createSkillTypeDto, userId);
    }

    @MessagePattern('skillmanagement.skillTypes.findAll')
    async findAll(payload: { userId: string }) {
        return this.skillTypesService.findAll(payload.userId);
    }

    @MessagePattern('skillmanagement.skillTypes.findByTrainingLevel')
    async findByTrainingLevel(payload: {
        trainingLevel: 'basic' | 'intermediate' | 'advanced';
        userId: string;
    }) {
        return this.skillTypesService.findByTrainingLevel(
            payload.trainingLevel,
            payload.userId
        );
    }

    @MessagePattern('skillmanagement.skillTypes.findOne')
    async findOne(payload: { id: string; userId: string }) {
        return this.skillTypesService.findOne(payload.id, payload.userId);
    }

    @MessagePattern('skillmanagement.skillTypes.update')
    async update(payload: {
        id: string;
        updateSkillTypeDto: UpdateSkillTypeDto;
        userId: string;
    }) {
        return this.skillTypesService.update(
            payload.id,
            payload.updateSkillTypeDto,
            payload.userId
        );
    }

    @MessagePattern('skillmanagement.skillTypes.remove')
    async remove(payload: { id: string; userId: string }) {
        return this.skillTypesService.remove(payload.id, payload.userId);
    }
}
