import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectModel } from '@nestjs/sequelize';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { SLATracker } from '../models/sla-tracker.model';
import { SLAAlert } from '../models/sla-alert.model';
import { SLACalculatorService } from '../services/sla-calculator.service';
import { SLAAlertService } from '../services/sla-alert.service';
import { SLAEscalationService } from '../services/sla-escalation.service';
import { Ticket } from '../../tickets/models/ticket.model';

/**
 * SLA Monitoring Job
 * Runs every 1 minute to:
 * 1. Check SLA thresholds (75%, 90%, 100%)
 * 2. Detect breaches
 * 3. Trigger escalations
 * 4. Emit real-time events for WebSocket broadcasts
 */
@Injectable()
export class SLAMonitoringJob {
    private readonly logger = new Logger(SLAMonitoringJob.name);

    constructor(
        @InjectModel(SLATracker) private slaTrackerModel: typeof SLATracker,
        @InjectModel(SLAAlert) private slaAlertModel: typeof SLAAlert,
        @InjectModel(Ticket) private ticketModel: typeof Ticket,
        private calculatorService: SLACalculatorService,
        private alertService: SLAAlertService,
        private escalationService: SLAEscalationService,
        private eventEmitter: EventEmitter2
    ) {}

    /**
     * Run SLA monitoring every 1 minute
     */
    @Cron(CronExpression.EVERY_MINUTE)
    async monitorSLAs() {
        try {
            // this.logger.debug('Starting SLA monitoring job');

            // Fetch all active SLA trackers
            const activeTrackers = await this.slaTrackerModel.findAll({
                where: {
                    // Only monitor active, non-paused SLAs that haven't been met/breached
                },
                include: [
                    {
                        model: Ticket,
                        required: true
                    }
                ]
            });

            // this.logger.debug(
            //     `Found ${activeTrackers.length} active SLA trackers`
            // );

            // Process each tracker
            for (const tracker of activeTrackers) {
                await this.checkSLAThresholds(tracker);
            }

            // this.logger.debug('SLA monitoring job completed');
        } catch (error) {
            this.logger.error('Error in SLA monitoring job:', error);
        }
    }

    /**
     * Check thresholds and send alerts for a single SLA tracker
     */
    private async checkSLAThresholds(tracker: SLATracker) {
        const ticket = tracker.ticket as any;

        // Skip if paused
        if (tracker.isPaused) {
            return;
        }

        const now = new Date();

        // ===== First Response SLA =====
        if (
            tracker.firstResponseStatus === 'pending' &&
            !tracker.firstResponseAt
        ) {
            const firstResponseDue = new Date(tracker.firstResponseDueAt);
            const timeRemainingMs = firstResponseDue.getTime() - now.getTime();
            const totalTimeMs =
                firstResponseDue.getTime() -
                new Date(tracker.createdAt).getTime();
            const percentageUsed = Math.max(
                0,
                100 - (timeRemainingMs / totalTimeMs) * 100
            );

            // Check for breach
            if (timeRemainingMs <= 0) {
                tracker.firstResponseStatus = 'breached';
                await tracker.save();

                await this.alertService.sendBreachAlert(
                    tracker,
                    'first_response'
                );

                this.eventEmitter.emit('sla.breached', {
                    trackerId: tracker.id,
                    ticketId: ticket.id,
                    slaType: 'first_response',
                    timestamp: now
                });

                // this.logger.warn(
                //     `First response SLA breached for ticket ${ticket.id}`
                // );
            }
            // Check for escalation threshold
            else if (
                tracker.escalationDueAt &&
                new Date(tracker.escalationDueAt) <= now
            ) {
                await this.escalationService.escalateTicket(tracker);

                this.eventEmitter.emit('sla.escalated', {
                    trackerId: tracker.id,
                    ticketId: ticket.id,
                    escalationType: 'first_response',
                    timestamp: now
                });

                // this.logger.warn(
                //     `First response SLA escalation triggered for ticket ${ticket.id}`
                // );
            }
            // Check for threshold alerts
            else {
                await this.checkThresholdAlerts(
                    tracker,
                    'first_response',
                    percentageUsed
                );
            }
        }

        // ===== Resolution SLA =====
        if (tracker.resolutionStatus === 'pending' && !tracker.resolutionAt) {
            const resolutionDue = new Date(tracker.resolutionDueAt);
            const timeRemainingMs = resolutionDue.getTime() - now.getTime();
            const totalTimeMs =
                resolutionDue.getTime() - new Date(tracker.createdAt).getTime();
            const percentageUsed = Math.max(
                0,
                100 - (timeRemainingMs / totalTimeMs) * 100
            );

            // Check for breach
            if (timeRemainingMs <= 0) {
                tracker.resolutionStatus = 'breached';
                await tracker.save();

                await this.alertService.sendBreachAlert(tracker, 'resolution');

                this.eventEmitter.emit('sla.breached', {
                    trackerId: tracker.id,
                    ticketId: ticket.id,
                    slaType: 'resolution',
                    timestamp: now
                });

                this.logger.warn(
                    `Resolution SLA breached for ticket ${ticket.id}`
                );
            }
            // Check for escalation threshold
            else if (
                tracker.escalationDueAt &&
                new Date(tracker.escalationDueAt) <= now
            ) {
                await this.escalationService.escalateTicket(tracker);

                this.eventEmitter.emit('sla.escalated', {
                    trackerId: tracker.id,
                    ticketId: ticket.id,
                    escalationType: 'resolution',
                    timestamp: now
                });

                this.logger.warn(
                    `Resolution SLA escalation triggered for ticket ${ticket.id}`
                );
            }
            // Check for threshold alerts
            else {
                await this.checkThresholdAlerts(
                    tracker,
                    'resolution',
                    percentageUsed
                );
            }
        }
    }

    /**
     * Check and send threshold alerts (75%, 90%, 100%)
     */
    private async checkThresholdAlerts(
        tracker: SLATracker,
        slaType: 'first_response' | 'resolution',
        percentageUsed: number
    ) {
        const ticket = tracker.ticket as any;
        const thresholds = [
            { percent: 75, alertType: '75_percent' as const },
            { percent: 90, alertType: '90_percent' as const },
            { percent: 100, alertType: '100_percent' as const }
        ];

        for (const threshold of thresholds) {
            if (percentageUsed >= threshold.percent) {
                // Check if alert already sent for this threshold
                const existingAlert = await this.slaAlertModel.findOne({
                    where: {
                        trackerId: tracker.id,
                        alertType: threshold.alertType
                    }
                });

                if (!existingAlert) {
                    // Send alert
                    if (threshold.alertType === '75_percent') {
                        await this.alertService.send75PercentAlert(
                            tracker,
                            slaType
                        );
                    } else if (threshold.alertType === '90_percent') {
                        await this.alertService.send90PercentAlert(
                            tracker,
                            slaType
                        );
                    } else if (threshold.alertType === '100_percent') {
                        await this.alertService.send100PercentAlert(
                            tracker,
                            slaType
                        );
                    }

                    // Emit event for real-time broadcast
                    this.eventEmitter.emit('sla.thresholdAlert', {
                        trackerId: tracker.id,
                        ticketId: ticket.id,
                        slaType,
                        threshold: threshold.percent,
                        percentage: percentageUsed,
                        alertType: threshold.alertType,
                        timestamp: new Date()
                    });

                    this.logger.warn(
                        `SLA ${threshold.percent}% threshold reached for ticket ${ticket.id}`
                    );
                }
            }
        }
    }
}
