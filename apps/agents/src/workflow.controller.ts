import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { WorkflowService } from './workflow.service';
import { CreateWorkflowDto, UpdateWorkflowDto } from './dto/workflow.dto';

@Controller('workflow')
export class WorkflowController {
    constructor(private readonly workflowService: WorkflowService) {}

    @MessagePattern('create_workflow')
    async createWorkflow(@Payload() createWorkflowDto: CreateWorkflowDto) {
        return this.workflowService.createWorkflow(createWorkflowDto);
    }

    @MessagePattern('get_workflows_by_agent')
    async getWorkflowsByAgent(@Payload() data: { agentId: string }) {
        // Note: data.agentId actually contains projectId when called from the new frontend logic
        return this.workflowService.getWorkflowsByProject(data.agentId);
    }

    @MessagePattern('get_workflow_by_id')
    async getWorkflowById(@Payload() data: { id: string }) {
        return this.workflowService.getWorkflowById(data.id);
    }

    @MessagePattern('update_workflow')
    async updateWorkflow(
        @Payload() data: { id: string; updateWorkflowDto: UpdateWorkflowDto }
    ) {
        return this.workflowService.updateWorkflow(
            data.id,
            data.updateWorkflowDto
        );
    }

    @MessagePattern('delete_workflow')
    async deleteWorkflow(@Payload() data: { id: string }) {
        return this.workflowService.deleteWorkflow(data.id);
    }

    @MessagePattern('save_workflow_data')
    async saveWorkflowData(
        @Payload() data: { agentId: string; workflowData: any }
    ) {
        return this.workflowService.saveWorkflowData(
            data.agentId,
            data.workflowData
        );
    }

    @MessagePattern('get_workflow_data')
    async getWorkflowData(@Payload() data: { agentId: string }) {
        return this.workflowService.getWorkflowData(data.agentId);
    }
}
