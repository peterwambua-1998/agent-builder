import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { HttpService } from '@nestjs/axios';
import { ActivatedWorkflow } from '../models/activated-workflow.model';
import { lastValueFrom } from 'rxjs';

@Injectable()
export class WorkflowSyncService {
    private readonly logger = new Logger(WorkflowSyncService.name);
    private readonly ADMIN_URL =
        process.env.ADMIN_SERVER_URL || 'http://localhost:8080';

    constructor(
        @InjectModel(ActivatedWorkflow)
        private activatedWorkflowModel: typeof ActivatedWorkflow,
        private httpService: HttpService
    ) {}

    /**
     * Fetch available workflows from admin marketplace
     */
    async fetchAvailableWorkflows(): Promise<any[]> {
        try {
            const response = await lastValueFrom(
                this.httpService.get(
                    `${this.ADMIN_URL}/api/automation-workflows/marketplace`
                )
            );
            console.log('response', response);

            return response.data || [];
        } catch (error) {
            this.logger.error(
                `Error fetching available workflows: ${error.message}`
            );
            return [];
        }
    }

    /**
     * Activate a workflow for a project
     * NOTE: Only ONE workflow can be active per project at a time
     * Activating a new workflow automatically deactivates the previous one
     */
    async activateWorkflow(
        adminWorkflowId: string,
        projectId: string,
        knowledgebases: Array<{ adminKnowledgebaseId: string; name: string }>,
        configuration?: any
    ): Promise<ActivatedWorkflow> {
        try {
            this.logger.log(
                `Activating workflow ${adminWorkflowId} for project ${projectId}`
            );

            // Fetch workflow definition from admin first to get the type
            const response = await lastValueFrom(
                this.httpService.get(
                    `${this.ADMIN_URL}/api/automation-workflows/${adminWorkflowId}`
                )
            );
            const workflow = response.data;

            // Deactivate other active workflows of the same type for this project
            await this.activatedWorkflowModel.update(
                { isActive: false },
                { where: { projectId, isActive: true, workflowType: workflow.workflowType } }
            );

            // Check if this workflow is already activated (but not active)
            const existingRecord = await this.activatedWorkflowModel.findOne({
                where: { projectId, adminWorkflowId }
            });

            const workflowDefinition = {
                nodes: workflow.nodes,
                edges: workflow.edges,
                variables: workflow.variables,
                configuration: workflow.configuration
            };

            if (existingRecord) {
                // Reactivate and update the existing record
                await existingRecord.update({
                    isActive: true,
                    workflowName: workflow.name,
                    workflowType: workflow.workflowType,
                    workflowDefinition,
                    version: workflow.version,
                    lastSyncedAt: new Date(),
                    knowledgebases,
                    configuration, // Save user-provided config
                    
                });
                this.logger.log(
                    `Reactivated and updated existing workflow ${existingRecord.id} for project ${projectId}`
                );
                return existingRecord;
            }

            // Create local activated workflow record (snapshot)
            const activatedWorkflow = await this.activatedWorkflowModel.create({
                projectId,
                adminWorkflowId,
                workflowName: workflow.name,
                workflowType: workflow.workflowType,
                workflowDefinition,
                activatedAt: new Date(),
                lastSyncedAt: new Date(),
                version: workflow.version,
                isActive: true,
                knowledgebases,
                configuration, // Save user-provided config
            });

            this.logger.log(
                `Workflow ${adminWorkflowId} activated successfully for project ${projectId}`
            );

            return activatedWorkflow;
        } catch (error) {
            this.logger.error(`Error activating workflow: ${error.message}`);
            throw error;
        }
    }

    /**
     * Deactivate a workflow for a project
     */
    async deactivateWorkflow(activatedWorkflowId: string): Promise<boolean> {
        try {
            const workflow =
                await this.activatedWorkflowModel.findByPk(activatedWorkflowId);
            if (!workflow) {
                throw new Error(
                    `Activated workflow ${activatedWorkflowId} not found`
                );
            }

            await workflow.update({ isActive: false });
            this.logger.log(`Workflow ${activatedWorkflowId} deactivated`);

            return true;
        } catch (error) {
            this.logger.error(`Error deactivating workflow: ${error.message}`);
            throw error;
        }
    }

    /**
     * Sync all workflows for a project with latest versions from admin
     */
    async syncProjectWorkflows(projectId: string): Promise<void> {
        try {
            this.logger.log(`Syncing workflows for project ${projectId}`);

            // Get all activated workflows for this project
            const activatedWorkflows =
                await this.activatedWorkflowModel.findAll({
                    where: { projectId, isActive: true }
                });

            for (const activated of activatedWorkflows) {
                try {
                    // Fetch latest version from admin
                    const response = await lastValueFrom(
                        this.httpService.get(
                            `${this.ADMIN_URL}/api/automation-workflows/${activated.adminWorkflowId}`
                        )
                    );

                    const latest = response.data;

                    // Update local snapshot if version changed
                    if (latest.version > activated.version) {
                        await activated.update({
                            workflowDefinition: {
                                nodes: latest.nodes,
                                edges: latest.edges,
                                variables: latest.variables,
                                configuration: latest.configuration
                            },
                            workflowName: latest.name,
                            lastSyncedAt: new Date(),
                            version: latest.version
                        });

                        this.logger.log(
                            `Workflow ${activated.adminWorkflowId} synced to version ${latest.version}`
                        );
                    }
                } catch (error) {
                    this.logger.warn(
                        `Error syncing workflow ${activated.adminWorkflowId}: ${error.message}`
                    );
                    // Continue with next workflow
                }
            }

            this.logger.log(
                `Workflows synced successfully for project ${projectId}`
            );
        } catch (error) {
            this.logger.error(`Error syncing workflows: ${error.message}`);
            throw error;
        }
    }

    /**
     * Get active workflows for a project
     */
    async getActiveWorkflows(projectId: string): Promise<ActivatedWorkflow[]> {
        return this.activatedWorkflowModel.findAll({
            where: { projectId, isActive: true },
            order: [['createdAt', 'DESC']]
        });
    }

    /**
     * Get workflow by ID
     */
    async getWorkflowById(
        workflowId: string
    ): Promise<ActivatedWorkflow | null> {
        return this.activatedWorkflowModel.findByPk(workflowId);
    }

    /**
     * Update workflow execution stats
     */
    async recordExecution(
        activatedWorkflowId: string,
        success: boolean
    ): Promise<void> {
        try {
            const workflow =
                await this.activatedWorkflowModel.findByPk(activatedWorkflowId);
            if (!workflow) return;

            await workflow.update({
                totalExecutions: workflow.totalExecutions + 1,
                successfulExecutions: success
                    ? workflow.successfulExecutions + 1
                    : workflow.successfulExecutions,
                failedExecutions: !success
                    ? workflow.failedExecutions + 1
                    : workflow.failedExecutions,
                lastExecutedAt: new Date()
            });
        } catch (error) {
            this.logger.error(`Error recording execution: ${error.message}`);
        }
    }
}
