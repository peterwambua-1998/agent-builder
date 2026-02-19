import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { SLAAlert } from '../models/sla-alert.model';
import { SLATracker } from '../models/sla-tracker.model';

@Injectable()
export class SLAAlertService {
    private readonly logger = new Logger(SLAAlertService.name);

    constructor(
        @InjectModel(SLAAlert)
        private slaAlertModel: typeof SLAAlert
    ) {}

    /**
     * Send 75% threshold alert
     */
    async send75PercentAlert(
        tracker: SLATracker,
        slaType: 'first_response' | 'resolution'
    ): Promise<SLAAlert> {
        return this.createAlert(tracker, '75_percent', slaType);
    }

    /**
     * Send 90% threshold alert
     */
    async send90PercentAlert(
        tracker: SLATracker,
        slaType: 'first_response' | 'resolution'
    ): Promise<SLAAlert> {
        return this.createAlert(tracker, '90_percent', slaType);
    }

    /**
     * Send 100% (about to breach) alert
     */
    async send100PercentAlert(
        tracker: SLATracker,
        slaType: 'first_response' | 'resolution'
    ): Promise<SLAAlert> {
        return this.createAlert(tracker, '100_percent', slaType);
    }

    /**
     * Send breach alert
     */
    async sendBreachAlert(
        tracker: SLATracker,
        slaType: 'first_response' | 'resolution'
    ): Promise<SLAAlert> {
        const alert = await this.createAlert(tracker, 'breached', slaType);

        this.logger.warn(
            `SLA BREACHED - Ticket: ${tracker.ticketId}, Type: ${slaType}`
        );

        // TODO: Send notifications to project stakeholders
        // - Email notifications
        // - In-app notifications
        // - WebSocket events

        return alert;
    }

    /**
     * Send escalation alert
     */
    async sendEscalationAlert(tracker: SLATracker): Promise<SLAAlert> {
        const alert = await this.createAlert(
            tracker,
            'escalation',
            'resolution'
        );

        this.logger.warn(
            `SLA ESCALATION - Ticket: ${tracker.ticketId}, Escalated At: ${tracker.escalatedAt}`
        );

        // TODO: Trigger escalation workflow
        // - Reassign to senior agent
        // - Notify management
        // - Create escalation history entry

        return alert;
    }

    /**
     * Acknowledge alert
     */
    async acknowledgeAlert(
        alertId: string,
        acknowledgedBy: string
    ): Promise<SLAAlert> {
        const alert = await this.slaAlertModel.findByPk(alertId);

        if (!alert) {
            throw new Error(`Alert ${alertId} not found`);
        }

        alert.acknowledged = true;
        alert.acknowledgedAt = new Date();
        alert.acknowledgedBy = acknowledgedBy;

        await alert.save();

        this.logger.log(`Alert ${alertId} acknowledged by ${acknowledgedBy}`);

        return alert;
    }

    /**
     * Get alerts for ticket
     */
    async getTicketAlerts(ticketId: string): Promise<SLAAlert[]> {
        return this.slaAlertModel.findAll({
            where: { ticketId },
            order: [['triggeredAt', 'DESC']]
        });
    }

    /**
     * Get alerts for project (dashboard view)
     */
    async getProjectAlerts(projectId: string): Promise<SLAAlert[]> {
        return this.slaAlertModel.findAll({
            where: { projectId },
            order: [['triggeredAt', 'DESC']],
            limit: 100
        });
    }

    /**
     * Get unacknowledged alerts
     */
    async getUnacknowledgedAlerts(projectId: string): Promise<SLAAlert[]> {
        return this.slaAlertModel.findAll({
            where: { projectId, acknowledged: false },
            order: [['triggeredAt', 'DESC']]
        });
    }

    /**
     * Create alert record
     */
    private async createAlert(
        tracker: SLATracker,
        alertType: string,
        slaType: 'first_response' | 'resolution'
    ): Promise<SLAAlert> {
        const message = this.getAlertMessage(alertType, slaType);

        const alert = await this.slaAlertModel.create({
            trackerId: tracker.id,
            ticketId: tracker.ticketId,
            projectId: tracker.projectId,
            alertType: alertType as any,
            slaType,
            message,
            notifiedUsers: []
        });

        this.logger.log(
            `Alert created - Type: ${alertType}, Ticket: ${tracker.ticketId}, SLA Type: ${slaType}`
        );

        return alert;
    }

    /**
     * Get alert message based on type
     */
    private getAlertMessage(
        alertType: string,
        slaType: 'first_response' | 'resolution'
    ): string {
        const slaLabel =
            slaType === 'first_response' ? 'First Response' : 'Resolution';

        switch (alertType) {
            case '75_percent':
                return `${slaLabel} SLA 75% elapsed`;
            case '90_percent':
                return `${slaLabel} SLA 90% elapsed - Critical`;
            case '100_percent':
                return `${slaLabel} SLA about to breach`;
            case 'breached':
                return `${slaLabel} SLA has been breached`;
            case 'escalation':
                return `Ticket escalated due to SLA escalation threshold`;
            default:
                return `${slaLabel} SLA alert`;
        }
    }
}
