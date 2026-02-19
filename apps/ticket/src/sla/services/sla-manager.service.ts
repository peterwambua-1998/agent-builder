import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { SLAPolicy } from '../models/sla-policy.model';
import { SLATracker } from '../models/sla-tracker.model';
import { SLAAlert } from '../models/sla-alert.model';
import { SLACalculatorService } from './sla-calculator.service';
import { SLAAlertService } from './sla-alert.service';

@Injectable()
export class SLAManagerService {
    private readonly logger = new Logger(SLAManagerService.name);

    constructor(
        @InjectModel(SLAPolicy)
        private slapolicyModel: typeof SLAPolicy,
        @InjectModel(SLATracker)
        private slaTrackerModel: typeof SLATracker,
        @InjectModel(SLAAlert)
        private slaAlertModel: typeof SLAAlert,
        private calculatorService: SLACalculatorService,
        private alertService: SLAAlertService
    ) {}

    /**
     * Initialize SLA tracking for a new ticket
     */
    async initializeSLA(
        ticket: any,
        projectId: string
    ): Promise<SLATracker | null> {
        try {
            this.logger.log(`Initializing SLA for ticket ${ticket.id}`);

            // Find matching SLA policy
            const policy = await this.findMatchingPolicy(ticket, projectId);
            if (!policy) {
                this.logger.warn(
                    `No matching SLA policy found for ticket ${ticket.id}`
                );
                return null;
            }

            // Calculate due dates
            const firstResponseDueAt =
                await this.calculatorService.calculateDueDate(
                    new Date(),
                    policy.firstResponseMinutes,
                    policy.businessHours,
                    policy.excludeWeekends,
                    policy.excludeHolidays
                );

            const resolutionDueAt =
                await this.calculatorService.calculateDueDate(
                    new Date(),
                    policy.resolutionMinutes,
                    policy.businessHours,
                    policy.excludeWeekends,
                    policy.excludeHolidays
                );

            const escalationDueAt = policy.escalationThresholdMinutes
                ? await this.calculatorService.calculateDueDate(
                      new Date(),
                      policy.escalationThresholdMinutes,
                      policy.businessHours,
                      policy.excludeWeekends,
                      policy.excludeHolidays
                  )
                : null;

            // Create tracker
            const tracker = await this.slaTrackerModel.create({
                ticketId: ticket.id,
                policyId: policy.id,
                projectId,
                firstResponseDueAt,
                resolutionDueAt,
                escalationDueAt
            });

            this.logger.log(
                `SLA initialized for ticket ${ticket.id} with policy ${policy.name}`
            );

            return tracker;
        } catch (error) {
            this.logger.error(`Error initializing SLA: ${error.message}`);
            throw error;
        }
    }

    /**
     * Record first response
     */
    async recordFirstResponse(ticketId: string): Promise<SLATracker> {
        try {
            const tracker = await this.slaTrackerModel.findOne({
                where: { ticketId }
            });

            if (!tracker) {
                throw new Error(`SLA tracker not found for ticket ${ticketId}`);
            }

            const now = new Date();
            tracker.firstResponseAt = now;
            tracker.firstResponseStatus =
                now <= tracker.firstResponseDueAt ? 'met' : 'breached';

            const timeRemaining =
                await this.calculatorService.calculateTimeRemaining(
                    tracker.firstResponseDueAt,
                    tracker.isPaused
                );

            tracker.firstResponsePercentage = Math.min(
                (100 * (tracker.firstResponseDueAt.getTime() - now.getTime())) /
                    (tracker.firstResponseDueAt.getTime() -
                        tracker.createdAt.getTime()),
                100
            );

            await tracker.save();

            this.logger.log(
                `First response recorded for ticket ${ticketId}. Status: ${tracker.firstResponseStatus}`
            );

            // Send notification if breached
            if (tracker.firstResponseStatus === 'breached') {
                await this.alertService.sendBreachAlert(
                    tracker,
                    'first_response'
                );
            }

            return tracker;
        } catch (error) {
            this.logger.error(
                `Error recording first response: ${error.message}`
            );
            throw error;
        }
    }

    /**
     * Record resolution
     */
    async recordResolution(ticketId: string): Promise<SLATracker> {
        try {
            const tracker = await this.slaTrackerModel.findOne({
                where: { ticketId }
            });

            if (!tracker) {
                throw new Error(`SLA tracker not found for ticket ${ticketId}`);
            }

            const now = new Date();
            let resolutionDueAt = tracker.resolutionDueAt;

            // Adjust for paused time
            if (tracker.isPaused && tracker.pausedAt) {
                const pausedMinutes = Math.floor(
                    (now.getTime() - tracker.pausedAt.getTime()) / 60000
                );
                resolutionDueAt = new Date(
                    resolutionDueAt.getTime() + pausedMinutes * 60000
                );
            }

            tracker.resolutionAt = now;
            tracker.resolutionStatus =
                now <= resolutionDueAt ? 'met' : 'breached';

            const timeRemaining =
                await this.calculatorService.calculateTimeRemaining(
                    resolutionDueAt,
                    tracker.isPaused
                );

            tracker.resolutionPercentage = Math.min(
                (100 * (resolutionDueAt.getTime() - now.getTime())) /
                    (resolutionDueAt.getTime() - tracker.createdAt.getTime()),
                100
            );

            await tracker.save();

            this.logger.log(
                `Resolution recorded for ticket ${ticketId}. Status: ${tracker.resolutionStatus}`
            );

            // Send notification if breached
            if (tracker.resolutionStatus === 'breached') {
                await this.alertService.sendBreachAlert(tracker, 'resolution');
            }

            return tracker;
        } catch (error) {
            this.logger.error(`Error recording resolution: ${error.message}`);
            throw error;
        }
    }

    /**
     * Pause SLA (e.g., waiting for customer)
     */
    async pauseSLA(ticketId: string, reason: string): Promise<SLATracker> {
        try {
            const tracker = await this.slaTrackerModel.findOne({
                where: { ticketId }
            });

            if (!tracker) {
                throw new Error(`SLA tracker not found for ticket ${ticketId}`);
            }

            tracker.isPaused = true;
            tracker.pausedAt = new Date();
            await tracker.save();

            this.logger.log(
                `SLA paused for ticket ${ticketId}. Reason: ${reason}`
            );

            return tracker;
        } catch (error) {
            this.logger.error(`Error pausing SLA: ${error.message}`);
            throw error;
        }
    }

    /**
     * Resume SLA and extend due dates by paused duration
     */
    async resumeSLA(ticketId: string): Promise<SLATracker> {
        try {
            const tracker = await this.slaTrackerModel.findOne({
                where: { ticketId }
            });

            if (!tracker) {
                throw new Error(`SLA tracker not found for ticket ${ticketId}`);
            }

            if (!tracker.isPaused || !tracker.pausedAt) {
                return tracker;
            }

            const pausedMinutes = Math.floor(
                (new Date().getTime() - tracker.pausedAt.getTime()) / 60000
            );

            // Extend due dates
            tracker.firstResponseDueAt = new Date(
                tracker.firstResponseDueAt.getTime() + pausedMinutes * 60000
            );
            tracker.resolutionDueAt = new Date(
                tracker.resolutionDueAt.getTime() + pausedMinutes * 60000
            );
            if (tracker.escalationDueAt) {
                tracker.escalationDueAt = new Date(
                    tracker.escalationDueAt.getTime() + pausedMinutes * 60000
                );
            }

            tracker.totalPausedMinutes += pausedMinutes;
            tracker.isPaused = false;
            tracker.pausedAt = null;

            // Add to pause history
            if (!tracker.pauseHistory) {
                tracker.pauseHistory = [];
            }
            tracker.pauseHistory.push({
                pausedAt: new Date(
                    new Date().getTime() - pausedMinutes * 60000
                ),
                resumedAt: new Date(),
                reason: 'manual_resume',
                durationMinutes: pausedMinutes
            });

            await tracker.save();

            this.logger.log(
                `SLA resumed for ticket ${ticketId}. Extended by ${pausedMinutes} minutes`
            );

            return tracker;
        } catch (error) {
            this.logger.error(`Error resuming SLA: ${error.message}`);
            throw error;
        }
    }

    /**
     * Get SLA tracker for a ticket
     */
    async getTracker(ticketId: string): Promise<SLATracker | null> {
        return this.slaTrackerModel.findOne({
            where: { ticketId }
        });
    }

    /**
     * Find matching SLA policy for a ticket
     */
    private async findMatchingPolicy(
        ticket: any,
        projectId: string
    ): Promise<SLAPolicy | null> {
        const policies = await this.slapolicyModel.findAll({
            where: { projectId, isActive: true },
            order: [['priority', 'ASC']]
        });

        for (const policy of policies) {
            if (this.policyMatches(policy, ticket)) {
                return policy;
            }
        }

        return null;
    }

    /**
     * Check if policy conditions match ticket
     */
    private policyMatches(policy: SLAPolicy, ticket: any): boolean {
        if (!policy.conditions) return true;

        if (
            policy.conditions.category &&
            !policy.conditions.category.includes(ticket.category_id)
        ) {
            return false;
        }

        if (
            policy.conditions.priority &&
            !policy.conditions.priority.includes(ticket.priority_id)
        ) {
            return false;
        }

        if (
            policy.conditions.status &&
            !policy.conditions.status.includes(ticket.status_id)
        ) {
            return false;
        }

        return true;
    }
}
