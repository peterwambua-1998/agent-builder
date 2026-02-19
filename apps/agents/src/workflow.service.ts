import {
    Injectable,
    NotFoundException,
    InternalServerErrorException
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Workflow } from './models/workflow.model';
import {
    CreateWorkflowDto,
    UpdateWorkflowDto,
    WorkflowResponseDto
} from './dto/workflow.dto';

@Injectable()
export class WorkflowService {
    constructor(
        @InjectModel(Workflow)
        private workflowModel: typeof Workflow
    ) {}

    async createWorkflow(
        createWorkflowDto: CreateWorkflowDto
    ): Promise<WorkflowResponseDto> {
        try {
            const workflow = await this.workflowModel.create(
                createWorkflowDto as any
            );
            return this.mapToDto(workflow);
        } catch (error) {
            console.error('Error creating workflow:', error);
            throw new InternalServerErrorException('Failed to create workflow');
        }
    }

    async getWorkflowsByProject(
        projectId: string
    ): Promise<WorkflowResponseDto[]> {
        try {
            const workflows = await this.workflowModel.findAll({
                where: { projectId, isActive: true },
                order: [['updatedAt', 'DESC']]
            });
            return workflows.map((workflow) => this.mapToDto(workflow));
        } catch (error) {
            console.error('Error fetching workflows:', error);
            throw new InternalServerErrorException('Failed to fetch workflows');
        }
    }

    async getWorkflowById(id: string): Promise<WorkflowResponseDto> {
        try {
            const workflow = await this.workflowModel.findByPk(id);
            if (!workflow) {
                throw new NotFoundException('Workflow not found');
            }
            return this.mapToDto(workflow);
        } catch (error) {
            if (error instanceof NotFoundException) {
                throw error;
            }
            console.error('Error fetching workflow:', error);
            throw new InternalServerErrorException('Failed to fetch workflow');
        }
    }

    async updateWorkflow(
        id: string,
        updateWorkflowDto: UpdateWorkflowDto
    ): Promise<WorkflowResponseDto> {
        try {
            const workflow = await this.workflowModel.findByPk(id);
            if (!workflow) {
                throw new NotFoundException('Workflow not found');
            }

            await workflow.update(updateWorkflowDto);
            return this.mapToDto(workflow);
        } catch (error) {
            if (error instanceof NotFoundException) {
                throw error;
            }
            console.error('Error updating workflow:', error);
            throw new InternalServerErrorException('Failed to update workflow');
        }
    }

    async deleteWorkflow(id: string): Promise<{ success: boolean }> {
        try {
            const workflow = await this.workflowModel.findByPk(id);
            if (!workflow) {
                throw new NotFoundException('Workflow not found');
            }

            // Soft delete by setting isActive to false
            await workflow.update({ isActive: false });
            return { success: true };
        } catch (error) {
            if (error instanceof NotFoundException) {
                throw error;
            }
            console.error('Error deleting workflow:', error);
            throw new InternalServerErrorException('Failed to delete workflow');
        }
    }

    async saveWorkflowData(
        agentId: string,
        workflowData: any
    ): Promise<WorkflowResponseDto> {
        try {
            // Look for existing workflow for this agent (assuming one workflow per agent for now)
            let workflow = await this.workflowModel.findOne({
                where: { agentId, isActive: true }
            });

            if (workflow) {
                // Update existing workflow
                await workflow.update({
                    nodes: workflowData.nodes,
                    edges: workflowData.edges,
                    variables: workflowData.variables,
                    version: workflowData.version || '1.0.0'
                });
            } else {
                // Create new workflow
                workflow = await this.workflowModel.create({
                    agentId,
                    projectId: workflowData.projectId,
                    name: `Workflow for Agent ${agentId}`,
                    description: 'Auto-generated workflow',
                    nodes: workflowData.nodes,
                    edges: workflowData.edges,
                    variables: workflowData.variables,
                    version: workflowData.version || '1.0.0'
                });
            }

            return this.mapToDto(workflow);
        } catch (error) {
            console.error('Error saving workflow data:', error);
            throw new InternalServerErrorException(
                'Failed to save workflow data'
            );
        }
    }

    async getWorkflowData(agentId: string): Promise<any> {
        try {
            const workflow = await this.workflowModel.findOne({
                where: { agentId, isActive: true }
            });

            if (!workflow) {
                return {
                    nodes: [],
                    edges: [],
                    variables: [],
                    version: '1.0.0',
                    lastSaved: null
                };
            }

            return {
                nodes: workflow.nodes,
                edges: workflow.edges,
                variables: workflow.variables,
                version: workflow.version,
                lastSaved: workflow.updatedAt.toISOString()
            };
        } catch (error) {
            console.error('Error getting workflow data:', error);
            throw new InternalServerErrorException(
                'Failed to get workflow data'
            );
        }
    }

    private mapToDto(workflow: Workflow): WorkflowResponseDto {
        return {
            id: workflow.id,
            agentId: workflow.agentId,
            projectId: workflow.projectId,
            name: workflow.name,
            description: workflow.description,
            nodes: workflow.nodes,
            edges: workflow.edges,
            variables: workflow.variables,
            version: workflow.version,
            isActive: workflow.isActive,
            createdAt: workflow.createdAt,
            updatedAt: workflow.updatedAt
        };
    }
}
