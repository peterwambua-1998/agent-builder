// TrainingRequirementsService with userId
import { Injectable } from '@nestjs/common';
import { TrainingRequirement } from './models/training-requirement.model';
import type { CreateTrainingRequirementDto } from './dto/create-training-requirement.dto';
import type { UpdateTrainingRequirementDto } from './dto/update-training-requirement.dto';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class TrainingRequirementsService {
    constructor(
        @InjectModel(TrainingRequirement)
        private readonly trainingRequirementModel: typeof TrainingRequirement
    ) {}

    async create(
        createTrainingRequirementDto: CreateTrainingRequirementDto,
        userId: string
    ): Promise<{
        success: boolean;
        message: string;
        data?: TrainingRequirement;
        error?: string;
    }> {
        try {
            const trainingRequirement =
                await this.trainingRequirementModel.create({
                    userId,
                    name: createTrainingRequirementDto.name,
                    type: createTrainingRequirementDto.type,
                    status: createTrainingRequirementDto.status,
                    description: createTrainingRequirementDto.description ?? '',
                    projectId: createTrainingRequirementDto.projectId
                } as any);

            return {
                success: true,
                message: 'Training requirement created successfully',
                data: trainingRequirement
            };
        } catch (error) {
            return {
                success: false,
                message: 'Training requirement creation failed',
                error: error.message
            };
        }
    }

    async findAll(userId: string): Promise<{
        success: boolean;
        message: string;
        data?: TrainingRequirement[];
        error?: string;
    }> {
        try {
            const requirements = await this.trainingRequirementModel.findAll({
                where: { userId },
                order: [['createdAt', 'DESC']]
            });

            return {
                success: true,
                message: 'Training requirements retrieved successfully',
                data: requirements
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to retrieve training requirements',
                error: error.message
            };
        }
    }

    async findByStatus(
        status: 'optional' | 'required',
        userId: string
    ): Promise<{
        success: boolean;
        message: string;
        data?: TrainingRequirement[];
        error?: string;
    }> {
        try {
            const requirements = await this.trainingRequirementModel.findAll({
                where: { userId, status },
                order: [['name', 'ASC']]
            });

            return {
                success: true,
                message: `${status} training requirements retrieved successfully`,
                data: requirements
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to retrieve training requirements by status',
                error: error.message
            };
        }
    }

    async findOne(
        id: string,
        userId: string
    ): Promise<{
        success: boolean;
        message: string;
        data?: TrainingRequirement;
        error?: string;
    }> {
        try {
            const requirement = await this.trainingRequirementModel.findOne({
                where: { id, userId }
            });

            if (!requirement) {
                return {
                    success: false,
                    message: 'Training requirement not found',
                    error: `Training requirement with ID ${id} not found for this user`
                };
            }

            return {
                success: true,
                message: 'Training requirement retrieved successfully',
                data: requirement
            };
        } catch (error) {
            return {
                success: false,
                message: 'Failed to retrieve training requirement',
                error: error.message
            };
        }
    }

    async update(
        id: string,
        updateTrainingRequirementDto: UpdateTrainingRequirementDto,
        userId: string
    ): Promise<{
        success: boolean;
        message: string;
        data?: TrainingRequirement;
        error?: string;
    }> {
        try {
            const requirementResult = await this.findOne(id, userId);
            if (!requirementResult.success) {
                return requirementResult;
            }

            const requirement = requirementResult.data!;
            await requirement.update(updateTrainingRequirementDto);

            return {
                success: true,
                message: 'Training requirement updated successfully',
                data: requirement
            };
        } catch (error) {
            return {
                success: false,
                message: 'Training requirement update failed',
                error: error.message
            };
        }
    }

    async remove(
        id: string,
        userId: string
    ): Promise<{
        success: boolean;
        message: string;
        error?: string;
    }> {
        try {
            const requirementResult = await this.findOne(id, userId);
            if (!requirementResult.success) {
                return {
                    success: false,
                    message: 'Training requirement deletion failed',
                    error: requirementResult.error
                };
            }

            await requirementResult.data!.destroy();

            return {
                success: true,
                message: 'Training requirement deleted successfully'
            };
        } catch (error) {
            return {
                success: false,
                message: 'Training requirement deletion failed',
                error: error.message
            };
        }
    }
}
