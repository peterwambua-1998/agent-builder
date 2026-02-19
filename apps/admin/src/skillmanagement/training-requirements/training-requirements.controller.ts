// training-requirements.controller.ts
import { Controller, UseGuards } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';
import { TrainingRequirementsService } from './training-requirements.service';
import type { CreateTrainingRequirementDto } from './dto/create-training-requirement.dto';
import type { UpdateTrainingRequirementDto } from './dto/update-training-requirement.dto';

@Controller()
export class TrainingRequirementsController {
    constructor(
        private readonly trainingRequirementsService: TrainingRequirementsService
    ) {}

    @MessagePattern('skillmanagement.trainingRequirements.create')
    async create(payload: {
        createTrainingRequirementDto: CreateTrainingRequirementDto;
        userId: string;
    }) {
        return this.trainingRequirementsService.create(
            payload.createTrainingRequirementDto,
            payload.userId
        );
    }

    @MessagePattern('skillmanagement.trainingRequirements.findAll')
    async findAll(payload: { userId: string }) {
        return this.trainingRequirementsService.findAll(payload.userId);
    }

    @MessagePattern('skillmanagement.trainingRequirements.findByStatus')
    async findByStatus(payload: {
        status: 'optional' | 'required';
        userId: string;
    }) {
        return this.trainingRequirementsService.findByStatus(
            payload.status,
            payload.userId
        );
    }

    @MessagePattern('skillmanagement.trainingRequirements.findOne')
    async findOne(payload: { id: string; userId: string }) {
        return this.trainingRequirementsService.findOne(
            payload.id,
            payload.userId
        );
    }

    @MessagePattern('skillmanagement.trainingRequirements.update')
    async update(payload: {
        id: string;
        updateTrainingRequirementDto: UpdateTrainingRequirementDto;
        userId: string;
    }) {
        return this.trainingRequirementsService.update(
            payload.id,
            payload.updateTrainingRequirementDto,
            payload.userId
        );
    }

    @MessagePattern('skillmanagement.trainingRequirements.remove')
    async remove(payload: { id: string; userId: string }) {
        return this.trainingRequirementsService.remove(
            payload.id,
            payload.userId
        );
    }
}
