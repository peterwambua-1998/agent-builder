import { WorkflowSyncService } from "../services/workflow-sync.service";
import { MessagePattern, Payload } from '@nestjs/microservices';
import { Controller, Logger } from '@nestjs/common';

@Controller()
export class WorkflowSyncController {
    private readonly logger = new Logger(WorkflowSyncController.name);

    /**
     *
     */
    constructor(
        private readonly workflowSyncService: WorkflowSyncService
    ) {

    }

    @MessagePattern('lead.activate.workflow')
    async activateWorkflow(
        @Payload()
        payload: {
            adminWorkflowId: string;
            projectId: string;
            knowledgebases: Array<{
                adminKnowledgebaseId: string;
                name: string;
            }>;
            configuration?: any;
        }
    ) {
        this.logger.log(
            `Activating workflow ${payload.adminWorkflowId} for project ${payload.projectId}`
        );

        try {
            const activatedWorkflow =
                await this.workflowSyncService.activateWorkflow(
                    payload.adminWorkflowId,
                    payload.projectId,
                    payload.knowledgebases,
                    payload.configuration
                );
            return {
                success: true,
                data: activatedWorkflow,
                message: `Workflow activated successfully`
            };
        } catch (error) {
            this.logger.error(`Error activating workflow: ${error.message}`);
            throw error;
        }
    }

    @MessagePattern('lead.automation.getActivatedWorkflows')
    async getActivatedWorkflows(
        @Payload() payload: { projectId: string; active?: string }
    ) {
        this.logger.log(
            `Fetching activated workflows for project ${payload.projectId}`
        );
        try {
            const workflows = await this.workflowSyncService.getActiveWorkflows(
                payload.projectId
            );

            // Filter by active status if provided
            const filtered =
                payload.active === 'true'
                    ? workflows.filter((w) => w.isActive)
                    : payload.active === 'false'
                        ? workflows.filter((w) => !w.isActive)
                        : workflows;

            return {
                success: true,
                data: filtered,
                count: filtered.length
            };
        } catch (error) {
            this.logger.error(
                `Error fetching activated workflows: ${error.message}`
            );
            throw error;
        }
    }
}