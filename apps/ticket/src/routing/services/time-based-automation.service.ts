import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectModel } from '@nestjs/sequelize';
import { ActivatedWorkflow } from '../models/activated-workflow.model';
import { Ticket } from '../../tickets/models/ticket.model';
import { WorkflowExecutorService } from './workflow-executor.service';
import { Op, Sequelize } from 'sequelize';

@Injectable()
export class TimeBasedAutomationService {
    private readonly logger = new Logger(TimeBasedAutomationService.name);

    constructor(
        @InjectModel(ActivatedWorkflow)
        private activatedWorkflowModel: typeof ActivatedWorkflow,
        @InjectModel(Ticket)
        private ticketModel: typeof Ticket,
        private workflowExecutorService: WorkflowExecutorService
    ) {}

    /**
     * Run every hour to check for time-based triggers
     */
    @Cron(CronExpression.EVERY_HOUR)
    async checkTimeBasedTriggers() {
        this.logger.log('Checking for time-based workflow triggers...');

        try {
            // 1. Fetch all active time_based workflows
            const timeBasedWorkflows =
                await this.activatedWorkflowModel.findAll({
                    where: {
                        workflowType: 'time_based',
                        isActive: true
                    }
                });

            if (timeBasedWorkflows.length === 0) {
                this.logger.debug('No active time-based workflows found.');
                return;
            }

            for (const workflow of timeBasedWorkflows) {
                await this.processWorkflow(workflow);
            }
        } catch (error) {
            this.logger.error(
                `Error in time-based automation job: ${error.message}`
            );
        }
    }

    private async processWorkflow(workflow: ActivatedWorkflow) {
        try {
            const config = workflow.configuration;

            if (!config) {
                return;
            }

            // --- 1. Handle Status Change (Stale Tickets) ---
            if (config.changeStatusAfterDays && config.ticketStatusId) {
                const daysThreshold = Number(config.changeStatusAfterDays);
                const targetStatusId = Number(config.ticketStatusId); // Convert to number

                if (!isNaN(daysThreshold) && !isNaN(targetStatusId)) {
                    const cutoffDate = new Date();
                    cutoffDate.setDate(cutoffDate.getDate() - daysThreshold);

                    const staleTickets = await this.ticketModel.findAll({
                        where: {
                            project_id: workflow.projectId,
                            status_id: { [Op.ne]: targetStatusId },
                            updatedAt: { [Op.lt]: cutoffDate }
                        },
                        limit: 100
                    });

                    if (staleTickets.length > 0) {
                        this.logger.log(
                            `Found ${staleTickets.length} stale tickets for workflow ${workflow.id} (Project: ${workflow.projectId}).`
                        );
                    }

                    for (const ticket of staleTickets) {
                        // Add trigger type to context so workflow knows why it's running
                        const ticketData = ticket.toJSON();
                        // @ts-ignore
                        ticketData.time_trigger_type = 'status_change';

                        await this.workflowExecutorService.executeWorkflows(
                            workflow.projectId,
                            ticketData,
                            'time_based'
                        );
                    }
                }
            }

            // --- 2. Handle Auto Follow-up ---
            if (config.autoFollowUpHours) {
                const hoursThreshold = Number(config.autoFollowUpHours);

                if (!isNaN(hoursThreshold)) {
                    const followUpCutoffDate = new Date();
                    followUpCutoffDate.setHours(
                        followUpCutoffDate.getHours() - hoursThreshold
                    );

                    // Find tickets that:
                    // 1. Have not been updated recently (older than threshold)
                    // 2. Have NOT had a follow-up sent SINCE the last update (or never)
                    const ticketsNeedingFollowUp =
                        await this.ticketModel.findAll({
                            where: {
                                project_id: workflow.projectId,
                                updatedAt: { [Op.lt]: followUpCutoffDate },
                                [Op.or]: [
                                    { last_auto_followup_at: null },
                                    {
                                        last_auto_followup_at: {
                                            [Op.lt]: Sequelize.col('updatedAt')
                                        }
                                    } // If followed up BEFORE last update, we can follow up again
                                ]
                            },
                            limit: 100
                        });

                    if (ticketsNeedingFollowUp.length > 0) {
                        this.logger.log(
                            `Found ${ticketsNeedingFollowUp.length} tickets needing follow-up for workflow ${workflow.id}.`
                        );
                    }

                    for (const ticket of ticketsNeedingFollowUp) {
                        // Update last_auto_followup_at FIRST to prevent double-processing if workflow fails or takes time
                        await this.ticketModel.update(
                            { last_auto_followup_at: new Date() },
                            { where: { id: ticket.id } }
                        );

                        const ticketData = ticket.toJSON();
                        // @ts-ignore
                        ticketData.time_trigger_type = 'auto_followup';

                        await this.workflowExecutorService.executeWorkflows(
                            workflow.projectId,
                            ticketData,
                            'time_based'
                        );
                    }
                }
            }
        } catch (error) {
            console.log(error);
            this.logger.error(
                `Failed to process time-based workflow ${workflow.id}: ${error.message}`
            );
        }
    }
}
