import { Controller, Logger } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { WorkflowSyncService } from '../services/workflow-sync.service';
import { WorkflowExecutorService } from '../services/workflow-executor.service';

@Controller()
export class AutomationController {
    private readonly logger = new Logger(AutomationController.name);

    constructor(
        private readonly workflowSyncService: WorkflowSyncService,
        private readonly workflowExecutorService: WorkflowExecutorService
    ) {}

    /**
     * Fetch available workflows from admin marketplace
     * Pattern: tickets-service.automation.getAvailableWorkflows
     */
    @MessagePattern('tickets-service.automation.getAvailableWorkflows')
    async getAvailableWorkflows(@Payload() payload: any) {
        this.logger.log('Fetching available workflows from admin marketplace');
        try {
            const workflows =
                await this.workflowSyncService.fetchAvailableWorkflows();
            return {
                success: true,
                data: workflows,
                count: workflows.length
            };
        } catch (error) {
            this.logger.error(
                `Error fetching available workflows: ${error.message}`
            );
            throw error;
        }
    }

    /**
     * Activate a workflow for current project
     * Pattern: tickets-service.automation.activateWorkflow
     */
    @MessagePattern('tickets-service.automation.activateWorkflow')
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

    /**
     * Get all activated workflows for current project
     * Pattern: tickets-service.automation.getActivatedWorkflows
     */
    @MessagePattern('tickets-service.automation.getActivatedWorkflows')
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

    /**
     * Get specific activated workflow details (read-only)
     * Pattern: tickets-service.automation.viewWorkflow
     */
    @MessagePattern('tickets-service.automation.viewWorkflow')
    async viewWorkflow(@Payload() payload: { workflowId: string }) {
        this.logger.log(`Viewing workflow ${payload.workflowId}`);
        try {
            const workflow = await this.workflowSyncService.getWorkflowById(
                payload.workflowId
            );
            return {
                success: true,
                data: workflow,
                note: 'This workflow is read-only and cannot be modified. It is managed by the administrator.'
            };
        } catch (error) {
            this.logger.error(`Error viewing workflow: ${error.message}`);
            throw error;
        }
    }

    /**
     * Toggle workflow active/inactive status
     * Pattern: tickets-service.automation.toggleWorkflowStatus
     */
    @MessagePattern('tickets-service.automation.toggleWorkflowStatus')
    async toggleWorkflowStatus(
        @Payload() payload: { workflowId: string; projectId?: string }
    ) {
        this.logger.log(
            `Toggling workflow ${payload.workflowId} status for project ${payload.projectId}`
        );
        try {
            const workflow = await this.workflowSyncService.getWorkflowById(
                payload.workflowId
            );

            if (!workflow) {
                throw new Error('Workflow not found');
            }

            if (payload.projectId && workflow.projectId !== payload.projectId) {
                throw new Error('Workflow does not belong to this project');
            }

            workflow.isActive = !workflow.isActive;
            await workflow.save();

            return {
                success: true,
                data: workflow,
                message: `Workflow is now ${workflow.isActive ? 'active' : 'inactive'}`
            };
        } catch (error) {
            this.logger.error(
                `Error toggling workflow status: ${error.message}`
            );
            throw error;
        }
    }

    /**
     * Deactivate a workflow
     * Pattern: tickets-service.automation.deactivateWorkflow
     */
    @MessagePattern('tickets-service.automation.deactivateWorkflow')
    async deactivateWorkflow(
        @Payload() payload: { workflowId: string; projectId?: string }
    ) {
        this.logger.log(
            `Deactivating workflow ${payload.workflowId} for project ${payload.projectId}`
        );
        try {
            await this.workflowSyncService.deactivateWorkflow(
                payload.workflowId
            );
            return {
                success: true,
                message: 'Workflow deactivated successfully'
            };
        } catch (error) {
            this.logger.error(`Error deactivating workflow: ${error.message}`);
            throw error;
        }
    }

    /**
     * Sync workflows from admin to get latest versions
     * Pattern: tickets-service.automation.syncWorkflows
     */
    @MessagePattern('tickets-service.automation.syncWorkflows')
    async syncWorkflows(@Payload() payload: { projectId: string }) {
        this.logger.log(`Syncing workflows for project ${payload.projectId}`);
        try {
            await this.workflowSyncService.syncProjectWorkflows(
                payload.projectId
            );
            return {
                success: true,
                message: 'Workflows synced successfully from admin'
            };
        } catch (error) {
            this.logger.error(`Error syncing workflows: ${error.message}`);
            throw error;
        }
    }

    /**
     * Get workflow execution statistics for project
     * Pattern: tickets-service.automation.getExecutionStats
     */
    @MessagePattern('tickets-service.automation.getExecutionStats')
    async getExecutionStats(@Payload() payload: { projectId: string }) {
        this.logger.log(
            `Getting execution stats for project ${payload.projectId}`
        );
        try {
            const workflows = await this.workflowSyncService.getActiveWorkflows(
                payload.projectId
            );

            const stats = {
                totalWorkflows: workflows.length,
                activeWorkflows: workflows.filter((w) => w.isActive).length,
                totalExecutions: workflows.reduce(
                    (sum, w) => sum + (w.totalExecutions || 0),
                    0
                ),
                successfulExecutions: workflows.reduce(
                    (sum, w) => sum + (w.successfulExecutions || 0),
                    0
                ),
                failedExecutions: workflows.reduce(
                    (sum, w) => sum + (w.failedExecutions || 0),
                    0
                ),
                successRate:
                    workflows.reduce(
                        (sum, w) => sum + (w.totalExecutions || 0),
                        0
                    ) > 0
                        ? (
                              (workflows.reduce(
                                  (sum, w) =>
                                      sum + (w.successfulExecutions || 0),
                                  0
                              ) /
                                  workflows.reduce(
                                      (sum, w) =>
                                          sum + (w.totalExecutions || 0),
                                      0
                                  )) *
                              100
                          ).toFixed(2)
                        : 0
            };

            return {
                success: true,
                data: stats
            };
        } catch (error) {
            this.logger.error(
                `Error getting execution stats: ${error.message}`
            );
            throw error;
        }
    }

    /**
     * Execute workflow manually (for testing/debugging)
     * Pattern: tickets-service.automation.executeWorkflow
     */
    @MessagePattern('tickets-service.automation.executeWorkflow')
    async executeWorkflow(
        @Payload()
        payload: {
            workflowId: string;
            ticketId: string;
            eventType: string;
            projectId: string;
        }
    ) {
        this.logger.log(
            `Executing workflow ${payload.workflowId} for ticket ${payload.ticketId}`
        );
        try {
            // Get the ticket data
            // Note: In production, this would fetch from tickets service
            const mockTicket = {
                id: payload.ticketId,
                projectId: payload.projectId,
                description: 'Test ticket',
                status: 'open'
            };

            const result = await this.workflowExecutorService.executeWorkflows(
                payload.projectId,
                mockTicket,
                payload.eventType as
                    | 'ticket_created'
                    | 'ticket_updated'
                    | 'ticket_resolved'
            );

            return {
                success: true,
                data: result
            };
        } catch (error) {
            this.logger.error(`Error executing workflow: ${error.message}`);
            throw error;
        }
    }
}
