import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { QuickSolution } from './entities/quick-solution.entity';
import { CreateQuickSolutionDto } from './dto/create-quick-solution.dto';
import { UpdateQuickSolutionDto } from './dto/update-quick-solution.dto';

@Injectable()
export class QuickSolutionService {
    constructor(
        @InjectModel(QuickSolution)
        private readonly quickSolutionModel: typeof QuickSolution
    ) {}

    async create(
        dto: CreateQuickSolutionDto,
        userId: string,
        projectId: string
    ): Promise<
        QuickSolution | { success: boolean; message: string; error: string }
    > {
        try {
            const quickSolution = await this.quickSolutionModel.create({
                title: dto.title,
                content: dto.content,
                categoryId: dto.categoryId,
                status: dto.status !== undefined ? dto.status : true, // Default to true if not provided
                userId,
                projectId
            } as any);

            return quickSolution.toJSON() as QuickSolution;
        } catch (error: any) {
            return {
                success: false,
                message: error.message || 'Failed to create quick solution',
                error: 'Creation Error'
            };
        }
    }

    async findAll(
        projectId: string,
        userId: string
    ): Promise<
        QuickSolution[] | { success: boolean; message: string; error: string }
    > {
        try {
            const quickSolutions = await this.quickSolutionModel.findAll({
                where: { projectId, userId },
                order: [['createdAt', 'DESC']]
            });
            return quickSolutions.map((qs) => qs.toJSON() as QuickSolution);
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to fetch quick solutions',
                error: 'Fetch Error'
            };
        }
    }

    async findOne(
       id: string,
        projectId: string,
        userId: string
    ): Promise<
        | QuickSolution
        | null
        | { success: boolean; message: string; error: string }
    > {
        try {
            const quickSolution = await this.quickSolutionModel.findOne({
                where: { id, projectId, userId }
            });
            return quickSolution
                ? (quickSolution.toJSON() as QuickSolution)
                : null;
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to fetch quick solution',
                error: 'Fetch Error'
            };
        }
    }

    async update(
       id: string,
        dto: UpdateQuickSolutionDto,
        userId: string,
        projectId: string
    ): Promise<[number, QuickSolution[]]> {
        return this.quickSolutionModel.update(dto, {
            where: { id, projectId, userId },
            returning: true
        });
    }

    async delete(
        id: string,  
        projectId: string,
        userId: string
    ): Promise<number | { success: boolean; message: string; error: string }> {
        try {
            console.log('DELETE attempt:', { id, projectId, userId });
            
            // Check if record exists with just the ID
            const recordById = await this.quickSolutionModel.findOne({
                where: { id }
            });
            console.log('Record by ID only:', recordById?.toJSON());
            
            // Check if record exists with ID and projectId
            const recordByIdAndProject = await this.quickSolutionModel.findOne({
                where: { id, projectId }
            });
            
            
            // Original check with all three
            const existing = await this.quickSolutionModel.findOne({
                where: { id, projectId, userId }
            });
            
            const result = await this.quickSolutionModel.destroy({
                where: { id, projectId, userId }
            });
            
            return result;
        } catch (error) {
            console.error('Delete error:', error);
            return {
                success: false,
                message: error.message || 'Failed to delete quick solution',
                error: 'Deletion Error'
            };
        }
    }
}