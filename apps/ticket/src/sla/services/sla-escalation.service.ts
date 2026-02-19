import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op } from 'sequelize';
import { SLATracker } from '../models/sla-tracker.model';
import { SLAAlertService } from './sla-alert.service';

@Injectable()
export class SLAEscalationService {
    private readonly logger = new Logger(SLAEscalationService.name);

    constructor(
        @InjectModel(SLATracker)
        private slaTrackerModel: typeof SLATracker,
        private alertService: SLAAlertService
    ) {}

    /**
     * Check if SLA escalation threshold is reached
     */
    async checkEscalationThreshold(tracker: SLATracker): Promise<boolean> {
        if (!tracker.escalationDueAt) {
            return false;
        }

        const now = new Date();
        return now >= tracker.escalationDueAt && !tracker.escalated;
    }

    /**
     * Escalate ticket (called when escalation threshold is reached)
     */
    async escalateTicket(tracker: SLATracker): Promise<SLATracker> {
        try {
            this.logger.log(
                `Escalating ticket ${tracker.ticketId} due to SLA escalation threshold`
            );

            tracker.escalated = true;
            tracker.escalatedAt = new Date();

            await tracker.save();

            // Send escalation alert
            await this.alertService.sendEscalationAlert(tracker);

            // TODO: Implement escalation workflow
            // 1. Reassign to senior agent or supervisor
            // 2. Add escalation note to ticket
            // 3. Notify management
            // 4. Trigger escalation workflow if configured
            // 5. Update ticket priority if configured

            return tracker;
        } catch (error) {
            this.logger.error(`Error escalating ticket: ${error.message}`);
            throw error;
        }
    }

    /**
     * Auto-reassign ticket to supervisor/senior agent
     */
    async reassignToSupervisor(
        ticketId: string,
        supervisorId: string
    ): Promise<void> {
        try {
            this.logger.log(
                `Reassigning ticket ${ticketId} to supervisor ${supervisorId}`
            );

            // TODO: Update ticket assignment through tickets service
            // const ticket = await this.ticketsService.findOne(ticketId);
            // await this.ticketsService.updateAssignment(ticketId, supervisorId);
            // await this.ticketsService.addNote(
            //   ticketId,
            //   `Auto-escalated due to SLA escalation threshold`,
            // );
        } catch (error) {
            this.logger.error(`Error reassigning ticket: ${error.message}`);
            throw error;
        }
    }

    /**
     * Get escalated tickets for a project
     */
    async getEscalatedTickets(projectId: string): Promise<SLATracker[]> {
        return this.slaTrackerModel.findAll({
            where: {
                projectId,
                escalated: true
            },
            order: [['escalatedAt', 'DESC']]
        });
    }

    /**
     * Get escalation statistics
     */
    async getEscalationStats(projectId: string): Promise<{
        totalEscalated: number;
        escalatedToday: number;
        escalatedThisWeek: number;
        escalatedThisMonth: number;
    }> {
        const now = new Date();
        const today = new Date(
            now.getFullYear(),
            now.getMonth(),
            now.getDate()
        );
        const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
        const monthAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);

        const [
            totalEscalated,
            escalatedToday,
            escalatedThisWeek,
            escalatedThisMonth
        ] = await Promise.all([
            this.slaTrackerModel.count({
                where: { projectId, escalated: true }
            }),
            this.slaTrackerModel.count({
                where: {
                    projectId,
                    escalated: true,
                    escalatedAt: {
                        [Op.gte]: today,
                        [Op.lt]: new Date(today.getTime() + 24 * 60 * 60 * 1000)
                    }
                }
            }),
            this.slaTrackerModel.count({
                where: {
                    projectId,
                    escalated: true,
                    escalatedAt: {
                        [Op.gte]: weekAgo
                    }
                }
            }),
            this.slaTrackerModel.count({
                where: {
                    projectId,
                    escalated: true,
                    escalatedAt: {
                        [Op.gte]: monthAgo
                    }
                }
            })
        ]);

        return {
            totalEscalated,
            escalatedToday,
            escalatedThisWeek,
            escalatedThisMonth
        };
    }
}
