// skill-categories.controller.ts
import { Controller, UseGuards } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';
import { SkillCategoriesService } from './skill-categories.service';
import type { CreateSkillCategoryDto } from './dto/create-skill-category.dto';
import type { UpdateSkillCategoryDto } from './dto/update-skill-category.dto';

@Controller()
export class SkillCategoriesController {
    constructor(private readonly categoriesService: SkillCategoriesService) {}

    @MessagePattern('skillmanagement.categories.create')
    async create(
        payload: CreateSkillCategoryDto & {
            userId: string;
            authorization?: string;
        }
    ) {
        // Extract the DTO properties from the flat payload
        const { userId, authorization, ...createSkillCategoryDto } = payload;

        return this.categoriesService.create(createSkillCategoryDto, userId);
    }

    @MessagePattern('skillmanagement.categories.findAll')
    async findAll(payload: { userId: string }) {
        return this.categoriesService.findAll(payload.userId);
    }

    @MessagePattern('skillmanagement.categories.findActive')
    async findActive(payload: { userId: string }) {
        return this.categoriesService.findActive(payload.userId);
    }

    @MessagePattern('skillmanagement.categories.findOne')
    async findOne(payload: { id: string; userId: string }) {
        return this.categoriesService.findOne(payload.id, payload.userId);
    }

    @MessagePattern('skillmanagement.categories.findByName')
    async findByName(payload: { name: string; userId: string }) {
        return this.categoriesService.findByName(payload.name, payload.userId);
    }

    @MessagePattern('skillmanagement.categories.update')
    async update(payload: {
        id: string;
        updateSkillCategoryDto: UpdateSkillCategoryDto;
        userId: string;
    }) {
        return this.categoriesService.update(
            payload.id,
            payload.updateSkillCategoryDto,
            payload.userId
        );
    }

    @MessagePattern('skillmanagement.categories.remove')
    async remove(payload: { id: string; userId: string }) {
        return this.categoriesService.remove(payload.id, payload.userId);
    }
}
