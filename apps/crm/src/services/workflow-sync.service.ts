import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { ActivatedWorkflow } from '../models/activated-workflow.model';
import { HttpService } from '@nestjs/axios';
import { lastValueFrom } from 'rxjs';

@Injectable()
export class WorkflowSyncService {
    private readonly logger = new Logger(WorkflowSyncService.name);
    private readonly ADMIN_URL = process.env.ADMIN_SERVER_URL || 'http://localhost:8080';
    /**
     *
     */
    constructor(
        @InjectModel(ActivatedWorkflow)
        private activatedWorkflowModel: typeof ActivatedWorkflow,
        private httpService: HttpService
    ) {

    }

    /**
     * Activate a workflow for project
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

            const existingRecord = await this.activatedWorkflowModel.findOne({
                where: { projectId, adminWorkflowId }
            });

            // Fetch workflow definition from admin
            const response = await lastValueFrom(
                this.httpService.get(
                    `${this.ADMIN_URL}/api/automation-workflows/${adminWorkflowId}`
                )
            );
            const workflow = response.data;

            console.log('workflow', workflow);

            const workflowDefinition = {
                nodes: workflow.nodes,
                edges: workflow.edges,
                variables: workflow.variables,
                configuration: workflow.configuration
            }

            if (existingRecord) {
                await existingRecord.update({
                    isActive: true,
                    workflowName: workflow.name,
                    workflowType: workflow.workflowType,
                    workflowDefinition,
                    version: workflow.version,
                    lastSyncedAt: new Date(),
                    knowledgebases,
                    configuration, // Save user-provided config
                })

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
     * Record workflow execution result
     */
    async recordExecution(
        workflowId: string,
        success: boolean
    ): Promise<void> {
        try {
            const workflow = await this.activatedWorkflowModel.findByPk(
                workflowId
            );
            if (workflow) {
                await workflow.increment({
                    totalExecutions: 1,
                    successfulExecutions: success ? 1 : 0,
                    failedExecutions: success ? 0 : 1
                });

                await workflow.update({
                    lastExecutedAt: new Date()
                });
            }
        } catch (error) {
            this.logger.error(
                `Failed to record execution for workflow ${workflowId}: ${error.message}`
            );
        }
    }
}