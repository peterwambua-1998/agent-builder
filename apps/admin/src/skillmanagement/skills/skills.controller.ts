// skills.controller.ts
import { Controller, UseGuards } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { SkillsService } from './skills.service';
import type { CreateSkillDto } from './dto/create-skill.dto';
import type { UpdateSkillDto } from './dto/update-skill.dto';

@Controller()
export class SkillsController {
    constructor(private readonly skillsService: SkillsService) {}

    @MessagePattern('skillmanagement.skills.create')
    async create(
        payload: CreateSkillDto & { userId: string; authorization?: string }
    ) {
        // Extract the DTO properties from the flat payload
        const { userId, authorization, ...createSkillDto } = payload;

        return this.skillsService.create(createSkillDto, userId);
    }

    @MessagePattern('skillmanagement.skills.findAll')
    async findAll(payload: { userId: string }) {
        return this.skillsService.findAll(payload.userId);
    }

    @MessagePattern('skillmanagement.skills.findByCategory')
    async findByCategory(payload: { categoryId: string; userId: string }) {
        return this.skillsService.findByCategory(
            payload.categoryId,
            payload.userId
        );
    }

    @MessagePattern('skillmanagement.skills.findByType')
    async findByType(payload: { typeId: string; userId: string }) {
        return this.skillsService.findByType(payload.typeId, payload.userId);
    }

    @MessagePattern('skillmanagement.skills.findOne')
    async findOne(@Payload() payload: { id: string; userId: string }) {
        const skill = await this.skillsService.findOne(
            payload.id,
            payload.userId
        );

        if (!skill) {
            return { success: false, message: 'Skill not found' };
        }

        return { success: true, data: skill };
    }

    @MessagePattern('skillmanagement.skills.update')
    async update(payload: {
        id: string;
        updateSkillDto: UpdateSkillDto;
        userId: string;
    }) {
        return this.skillsService.update(
            payload.id,
            payload.updateSkillDto,
            payload.userId
        );
    }

    @MessagePattern('skillmanagement.skills.remove')
    async remove(payload: { id: string; userId: string }) {
        return this.skillsService.remove(payload.id, payload.userId);
    }
}
