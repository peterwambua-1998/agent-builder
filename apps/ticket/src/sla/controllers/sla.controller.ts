import { Controller, Logger } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { InjectModel } from '@nestjs/sequelize';
import { SLAPolicy } from '../models/sla-policy.model';
import { SLATracker } from '../models/sla-tracker.model';
import { SLAAlert } from '../models/sla-alert.model';
import { SLAManagerService } from '../services/sla-manager.service';
import { SLACalculatorService } from '../services/sla-calculator.service';
import { SLAEscalationService } from '../services/sla-escalation.service';
import {
    CreateSLAPolicyDto,
    UpdateSLAPolicyDto
} from '../dto/create-sla-policy.dto';
import { Op } from 'sequelize';

@Controller()
export class SLAController {
    private readonly logger = new Logger(SLAController.name);

    constructor(
        @InjectModel(SLAPolicy)
        private slapolicyModel: typeof SLAPolicy,
        @InjectModel(SLATracker)
        private slaTrackerModel: typeof SLATracker,
        @InjectModel(SLAAlert)
        private slaAlertModel: typeof SLAAlert,
        private managerService: SLAManagerService,
        private calculatorService: SLACalculatorService,
        private escalationService: SLAEscalationService
    ) {}

    /**
     * Create SLA Policy
     */
    @MessagePattern('tickets-service.sla.createPolicy')
    async createPolicy(
        @Payload() payload: { projectId: string; dto: CreateSLAPolicyDto }
    ) {
        try {
            this.logger.log(
                `Creating SLA policy for project ${payload.projectId}`
            );

            const policy = await this.slapolicyModel.create({
                ...payload.dto,
                projectId: payload.projectId,
                isActive: true
            });

            return { success: true, data: policy };
        } catch (error) {
            this.logger.error('Error creating SLA policy:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Get all SLA policies for a project
     */
    @MessagePattern('tickets-service.sla.getPolicies')
    async getPolicies(@Payload() payload: { projectId: string }) {
        try {
            this.logger.log(
                `Fetching SLA policies for project ${payload.projectId}`
            );

            const policies = await this.slapolicyModel.findAll({
                where: { projectId: payload.projectId },
                order: [['priority', 'ASC']]
            });

            return { success: true, data: policies };
        } catch (error) {
            this.logger.error('Error fetching SLA policies:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Get single SLA policy
     */
    @MessagePattern('tickets-service.sla.getPolicy')
    async getPolicy(@Payload() payload: { policyId: string }) {
        try {
            const policy = await this.slapolicyModel.findByPk(payload.policyId);

            if (!policy) {
                return { success: false, error: 'Policy not found' };
            }

            return { success: true, data: policy };
        } catch (error) {
            this.logger.error('Error fetching SLA policy:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Update SLA Policy
     */
    @MessagePattern('tickets-service.sla.updatePolicy')
    async updatePolicy(
        @Payload() payload: { policyId: string; dto: UpdateSLAPolicyDto }
    ) {
        try {
            this.logger.log(`Updating SLA policy ${payload.policyId}`);

            const policy = await this.slapolicyModel.findByPk(payload.policyId);

            if (!policy) {
                return { success: false, error: 'Policy not found' };
            }

            await policy.update(payload.dto);

            return { success: true, data: policy };
        } catch (error) {
            this.logger.error('Error updating SLA policy:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Delete SLA Policy
     */
    @MessagePattern('tickets-service.sla.deletePolicy')
    async deletePolicy(@Payload() payload: { policyId: string }) {
        try {
            this.logger.log(`Deleting SLA policy ${payload.policyId}`);

            const policy = await this.slapolicyModel.findByPk(payload.policyId);

            if (!policy) {
                return { success: false, error: 'Policy not found' };
            }

            await policy.destroy();

            return { success: true, message: 'Policy deleted successfully' };
        } catch (error) {
            this.logger.error('Error deleting SLA policy:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Get SLA tracker for a ticket
     */
    @MessagePattern('tickets-service.sla.getTracker')
    async getTracker(@Payload() payload: { ticketId: string }) {
        try {
            const tracker = await this.managerService.getTracker(
                payload.ticketId
            );

            if (!tracker) {
                return {
                    success: false,
                    error: 'SLA tracker not found for this ticket'
                };
            }

            return { success: true, data: tracker };
        } catch (error) {
            this.logger.error('Error fetching SLA tracker:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Get SLA statistics for a project
     */
    @MessagePattern('tickets-service.sla.getStats')
    async getStats(@Payload() payload: { projectId: string }) {
        try {
            this.logger.log(
                `Fetching SLA stats for project ${payload.projectId}`
            );

            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const tomorrow = new Date(today);
            tomorrow.setDate(tomorrow.getDate() + 1);

            const [
                totalTrackers,
                pendingFirstResponse,
                pendingResolution,
                breachedFirstResponse,
                breachedResolution,
                metFirstResponse,
                metResolution,
                escalatedToday
            ] = await Promise.all([
                this.slaTrackerModel.count({
                    where: { projectId: payload.projectId }
                }),
                this.slaTrackerModel.count({
                    where: {
                        projectId: payload.projectId,
                        firstResponseStatus: 'pending'
                    }
                }),
                this.slaTrackerModel.count({
                    where: {
                        projectId: payload.projectId,
                        resolutionStatus: 'pending'
                    }
                }),
                this.slaTrackerModel.count({
                    where: {
                        projectId: payload.projectId,
                        firstResponseStatus: 'breached'
                    }
                }),
                this.slaTrackerModel.count({
                    where: {
                        projectId: payload.projectId,
                        resolutionStatus: 'breached'
                    }
                }),
                this.slaTrackerModel.count({
                    where: {
                        projectId: payload.projectId,
                        firstResponseStatus: 'met'
                    }
                }),
                this.slaTrackerModel.count({
                    where: {
                        projectId: payload.projectId,
                        resolutionStatus: 'met'
                    }
                }),
                this.slaTrackerModel.count({
                    where: {
                        projectId: payload.projectId,
                        escalated: true,
                        escalatedAt: {
                            [Op.gte]: today,
                            [Op.lt]: tomorrow
                        }
                    }
                })
            ]);

            const stats = {
                total: totalTrackers,
                pending: {
                    firstResponse: pendingFirstResponse,
                    resolution: pendingResolution
                },
                breached: {
                    firstResponse: breachedFirstResponse,
                    resolution: breachedResolution
                },
                met: {
                    firstResponse: metFirstResponse,
                    resolution: metResolution
                },
                escalatedToday
            };

            return { success: true, data: stats };
        } catch (error) {
            this.logger.error('Error fetching SLA stats:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Pause SLA for a ticket
     */
    @MessagePattern('tickets-service.sla.pause')
    async pauseSLA(@Payload() payload: { ticketId: string; reason: string }) {
        try {
            const tracker = await this.managerService.pauseSLA(
                payload.ticketId,
                payload.reason
            );

            return { success: true, data: tracker };
        } catch (error) {
            this.logger.error('Error pausing SLA:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Resume SLA for a ticket
     */
    @MessagePattern('tickets-service.sla.resume')
    async resumeSLA(@Payload() payload: { ticketId: string }) {
        try {
            const tracker = await this.managerService.resumeSLA(
                payload.ticketId
            );

            return { success: true, data: tracker };
        } catch (error) {
            this.logger.error('Error resuming SLA:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Get SLA alerts for a project
     */
    @MessagePattern('tickets-service.sla.getAlerts')
    async getAlerts(@Payload() payload: { projectId: string; limit?: number }) {
        try {
            const alerts = await this.slaAlertModel.findAll({
                where: { projectId: payload.projectId },
                order: [['createdAt', 'DESC']],
                limit: payload.limit || 50
            });

            return { success: true, data: alerts };
        } catch (error) {
            this.logger.error('Error fetching SLA alerts:', error);
            return { success: false, error: error.message };
        }
    }
}
