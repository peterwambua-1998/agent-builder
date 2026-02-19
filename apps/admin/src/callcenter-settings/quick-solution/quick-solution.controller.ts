import { Controller, UsePipes, ValidationPipe } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';
import { QuickSolutionService } from './quick-solution.service';
import { CreateQuickSolutionDto } from './dto/create-quick-solution.dto';
import { UpdateQuickSolutionDto } from './dto/update-quick-solution.dto';
import { QuickSolution } from './entities/quick-solution.entity';

@Controller()
export class QuickSolutionController {
    constructor(private readonly quickSolutionService: QuickSolutionService) {}

    @MessagePattern('quicksolution.create')
    @UsePipes(new ValidationPipe({ transform: true }))
    async create(
        payload: CreateQuickSolutionDto & { userId: string; projectId: string }
    ): Promise<
        QuickSolution | { success: boolean; message: string; error: string }
    > {
        if (!payload.userId || !payload.projectId) {
            return {
                success: false,
                message: 'userId and projectId are required',
                error: 'Invalid payload'
            };
        }
        const { userId, projectId, ...dto } = payload;
        return this.quickSolutionService.create(dto, userId, projectId);
    }

    @MessagePattern('quicksolution.findAll')
    async findAll(payload: {
        projectId: string;
        userId: string;
    }): Promise<
        QuickSolution[] | { success: boolean; message: string; error: string }
    > {
        if (!payload.userId || !payload.projectId) {
            return {
                success: false,
                message: 'userId and projectId are required',
                error: 'Invalid payload'
            };
        }
        return this.quickSolutionService.findAll(
            payload.projectId,
            payload.userId
        );
    }

    @MessagePattern('quicksolution.findOne')
    async findOne(payload: {
      id: string;
        projectId: string;
        userId: string;
    }): Promise<
        | QuickSolution
        | null
        | { success: boolean; message: string; error: string }
    > {
        if (!payload.id || !payload.userId || !payload.projectId) {
            return {
                success: false,
                message: 'id, userId, and projectId are required',
                error: 'Invalid payload'
            };
        }
        return this.quickSolutionService.findOne(
            payload.id,
            payload.projectId,
            payload.userId
        );
    }

    @MessagePattern('quicksolution.update')
    async update(
        payload: UpdateQuickSolutionDto & {
            id: string;
            userId: string;
            projectId: string;
        }
    ): Promise<
        QuickSolution | { success: boolean; message: string; error: string }
    > {
        const { id, userId, projectId, ...dto } = payload;

        // --- Validation with specific messages ---
        if (!id) {
            return {
                success: false,
                message: 'Quick Solution ID is required.',
                error: 'Missing id'
            };
        }

        if (!userId) {
            return {
                success: false,
                message: 'User ID is required.',
                error: 'Missing userId'
            };
        }

        if (!projectId) {
            return {
                success: false,
                message: 'Project ID is required.',
                error: 'Missing projectId'
            };
        }

        try {
            const [numberOfAffectedRows, updatedSolutions] =
                await this.quickSolutionService.update(
                    id,
                    dto,
                    userId,
                    projectId
                );

            if (numberOfAffectedRows === 0) {
                return {
                    success: false,
                    message: 'Quick solution not found or not updated.',
                    error: 'Not Found'
                };
            }

            // Return updated record
            return updatedSolutions[0].toJSON() as QuickSolution;
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to update quick solution.',
                error: 'Update Error'
            };
        }
    }

    @MessagePattern('quicksolution.delete')
    async delete(payload: {
         id: string,  
        projectId: string;
        userId: string;
    }): Promise<
        | { success: boolean; message: string }
        | { success: boolean; message: string; error: string }
    > {
        if (!payload.id || !payload.userId || !payload.projectId) {
            return {
                success: false,
                message: 'id, userId, and projectId are required',
                error: 'Invalid payload'
            };
        }
        try {
            const result = await this.quickSolutionService.delete(
                payload.id,
                payload.projectId,
                payload.userId
            );
            if (typeof result === 'object' && 'error' in result) {
                return result;
            }
            return {
                success: result > 0,
                message:
                    result > 0
                        ? 'Quick solution deleted successfully'
                        : 'Quick solution not found'
            };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to delete quick solution',
                error: 'Deletion Error'
            };
        }
    }
}
