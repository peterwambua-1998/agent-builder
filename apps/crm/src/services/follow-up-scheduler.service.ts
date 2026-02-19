import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectModel } from '@nestjs/sequelize';
import { Op } from 'sequelize';
import { LeadFollowUp, FollowUpStatus } from '../models/lead-follow-up.model';
import { Lead } from '../models/lead.model';
import { PotentialClient } from '../models/potential-client.model';
import { PotentialContact } from '../models/potential-contact.model';
import { NotificationService } from './notification.service';
import { LeadActivityService } from './lead-activity.service';

@Injectable()
export class FollowUpSchedulerService {
    private readonly logger = new Logger(FollowUpSchedulerService.name);

    constructor(
        @InjectModel(LeadFollowUp)
        private readonly followUpModel: typeof LeadFollowUp,
        private readonly notificationService: NotificationService,
        private readonly activityService: LeadActivityService
    ) {}

    // Run every 5 minutes to check for reminder notifications
    @Cron('0 * * * * *')
    async handleReminderNotifications() {
        // this.logger.debug('Checking for follow-up reminders...');

        try {
            const now = new Date();
            const next5Minutes = new Date(now.getTime() + 5 * 60 * 1000);

            // Find follow-ups that need reminders in the next 5 minutes
            const followUps = await this.followUpModel.findAll({
                where: {
                    status: FollowUpStatus.SCHEDULED,
                    reminderMinutes: {
                        [Op.not]: null
                    },
                    // Using Sequelize literal for date arithmetic
                    [Op.and]: [
                        {
                            scheduledDate: {
                                [Op.gte]: now // Scheduled date is still in the future
                            }
                        }
                    ]
                },
                include: [
                    {
                        model: Lead
                    }
                ]
            });

            // Filter follow-ups where reminder time has been reached
            const followUpsNeedingReminders = followUps.filter((followUp) => {
                const reminderTime = new Date(followUp.scheduledDate);
                reminderTime.setMinutes(
                    reminderTime.getMinutes() - followUp.reminderMinutes
                );

                // Check if reminder hasn't been sent and current time >= reminder time
                const metadata = followUp.metadata || {};
                return !metadata.reminderSent && now >= reminderTime;
            });

            // console.log(
            //     'follow ups needing reminder',
            //     followUpsNeedingReminders
            // );

            // this.logger.debug(
            //     `Found ${followUpsNeedingReminders.length} follow-ups needing reminders`
            // );

            for (const followUp of followUpsNeedingReminders) {
                try {
                    await this.notificationService.sendFollowUpReminder(
                        followUp
                    );

                    // Update metadata to mark reminder as sent
                    await followUp.update({
                        metadata: {
                            ...followUp.metadata,
                            reminderSent: true,
                            reminderSentAt: new Date()
                        }
                    });
                    let dateTimeDesc = `${new Date(followUp.scheduledDate).toLocaleDateString()} at ${new Date(followUp.scheduledDate).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`;
                    // Log activity
                    await this.activityService.createActivity({
                        leadId: followUp.leadId,
                        type: 'NOTE',
                        title: 'Follow-up reminder sent',
                        description: `Reminder sent for ${followUp.channel} follow-up scheduled at ${dateTimeDesc}`,
                        metadata: {
                            followUpId: followUp.id,
                            reminderType: 'automated',
                            reminderMinutes: followUp.reminderMinutes
                        },
                        performedBy: followUp.assignedTo,
                        isAutomated: true
                    });

                    // this.logger.debug(
                    //     `Sent reminder for follow-up ${followUp.id}`
                    // );
                } catch (error) {
                    this.logger.error(
                        `Failed to send reminder for follow-up ${followUp.id}:`,
                        error
                    );
                }
            }
        } catch (error) {
            this.logger.error('Error in handleReminderNotifications:', error);
        }
    }

    // Run every 30 minutes to check for overdue follow-ups
    @Cron('0,30 * * * *')
    async handleOverdueFollowUps() {
        // this.logger.debug('Checking for overdue follow-ups...');

        try {
            const now = new Date();
            const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);

            // Find follow-ups that are overdue (scheduled date is in the past)
            // but haven't been marked as missed yet
            const overdueFollowUps = await this.followUpModel.findAll({
                where: {
                    status: FollowUpStatus.SCHEDULED,
                    scheduledDate: { [Op.lt]: oneHourAgo }, // At least 1 hour overdue
                    [Op.or]: [
                        { metadata: null },
                        { [Op.not]: { 'metadata.overdueNotified': true } }
                    ]
                },
                include: [
                    {
                        model: Lead
                    }
                ]
            });

            this.logger.debug(
                `Found ${overdueFollowUps.length} overdue follow-ups`
            );

            for (const followUp of overdueFollowUps) {
                try {
                    // Send overdue notification
                    await this.notificationService.notifyOverdueFollowUp(
                        followUp
                    );

                    // Update metadata to mark as overdue notified
                    await followUp.update({
                        metadata: {
                            ...followUp.metadata,
                            overdueNotified: true,
                            overdueNotifiedAt: new Date()
                        }
                    });
                    let dateTimeDesc = `${new Date(followUp.scheduledDate).toLocaleDateString()} at ${new Date(followUp.scheduledDate).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`;
                    // Log activity
                    await this.activityService.createActivity({
                        leadId: followUp.leadId,
                        type: 'NOTE',
                        title: 'Follow-up overdue',
                        description: `Follow-up via ${followUp.channel} is overdue (was scheduled for ${dateTimeDesc})`,
                        metadata: {
                            followUpId: followUp.id,
                            overdueSince: followUp.scheduledDate,
                            hoursOverdue: Math.floor(
                                (now.getTime() -
                                    followUp.scheduledDate.getTime()) /
                                    (1000 * 60 * 60)
                            )
                        },
                        performedBy: followUp.assignedTo,
                        isAutomated: true
                    });

                    // this.logger.debug(
                    //     `Sent overdue notification for follow-up ${followUp.id}`
                    // );
                } catch (error) {
                    this.logger.error(
                        `Failed to send overdue notification for follow-up ${followUp.id}:`,
                        error
                    );
                }
            }
        } catch (error) {
            this.logger.error('Error in handleOverdueFollowUps:', error);
        }
    }

    // Run daily at 9 AM to mark very old overdue follow-ups as missed
    @Cron('0 9 * * *')
    async handleMissedFollowUps() {
        // this.logger.debug('Checking for follow-ups to mark as missed...');

        try {
            const now = new Date();
            const threeDaysAgo = new Date(
                now.getTime() - 3 * 24 * 60 * 60 * 1000
            );

            // Find follow-ups that are more than 3 days overdue
            const veryOverdueFollowUps = await this.followUpModel.findAll({
                where: {
                    status: FollowUpStatus.SCHEDULED,
                    scheduledDate: { [Op.lt]: threeDaysAgo }
                },
                include: [
                    {
                        model: Lead
                    }
                ]
            });

            // this.logger.debug(
            //     `Found ${veryOverdueFollowUps.length} follow-ups to mark as missed`
            // );

            for (const followUp of veryOverdueFollowUps) {
                try {
                    // Mark as missed
                    await followUp.update({
                        status: FollowUpStatus.MISSED,
                        metadata: {
                            ...followUp.metadata,
                            autoMarkedAsMissed: true,
                            autoMarkedAsMissedAt: new Date()
                        }
                    });
                    let dateTimeDesc = `${new Date(followUp.scheduledDate).toLocaleDateString()} at ${new Date(followUp.scheduledDate).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`;

                    // Log activity
                    await this.activityService.createActivity({
                        leadId: followUp.leadId,
                        type: 'STATUS_CHANGE',
                        title: 'Follow-up marked as missed',
                        description: `Follow-up automatically marked as missed (was scheduled for ${dateTimeDesc})`,
                        metadata: {
                            followUpId: followUp.id,
                            previousStatus: FollowUpStatus.SCHEDULED,
                            newStatus: FollowUpStatus.MISSED,
                            autoMarked: true
                        },
                        performedBy: followUp.assignedTo,
                        isAutomated: true
                    });

                    // this.logger.debug(
                    //     `Marked follow-up ${followUp.id} as missed`
                    // );
                } catch (error) {
                    this.logger.error(
                        `Failed to mark follow-up ${followUp.id} as missed:`,
                        error
                    );
                }
            }
        } catch (error) {
            this.logger.error('Error in handleMissedFollowUps:', error);
        }
    }

    // Run daily at 8 AM to send daily digest of upcoming follow-ups
    @Cron('0 8 * * *')
    async sendDailyDigest() {
        // this.logger.debug('Sending daily follow-up digest...');

        try {
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const tomorrow = new Date(today);
            tomorrow.setDate(tomorrow.getDate() + 1);

            // Get all follow-ups scheduled for today, grouped by assignee
            const todaysFollowUps = await this.followUpModel.findAll({
                where: {
                    status: FollowUpStatus.SCHEDULED,
                    scheduledDate: {
                        [Op.gte]: today,
                        [Op.lt]: tomorrow
                    }
                },
                include: [
                    {
                        model: Lead
                    }
                ],
                order: [
                    ['assignedTo', 'ASC'],
                    ['scheduledDate', 'ASC']
                ]
            });

            if (todaysFollowUps.length === 0) {
                // this.logger.debug('No follow-ups scheduled for today');
                return;
            }

            // Group by assignee
            const followUpsByAssignee = todaysFollowUps.reduce(
                (acc, followUp) => {
                    if (!acc[followUp.assignedTo]) {
                        acc[followUp.assignedTo] = [];
                    }
                    acc[followUp.assignedTo].push(followUp);
                    return acc;
                },
                {} as Record<string, LeadFollowUp[]>
            );

            // this.logger.debug(
            //     `Sending daily digest to ${Object.keys(followUpsByAssignee).length} assignees`
            // );

            // Send digest to each assignee
            for (const [assigneeId, followUps] of Object.entries(
                followUpsByAssignee
            )) {
                try {
                    await this.sendDailyDigestToAssignee(assigneeId, followUps);
                } catch (error) {
                    this.logger.error(
                        `Failed to send daily digest to assignee ${assigneeId}:`,
                        error
                    );
                }
            }
        } catch (error) {
            this.logger.error('Error in sendDailyDigest:', error);
        }
    }

    private async sendDailyDigestToAssignee(
        assigneeId: string,
        followUps: LeadFollowUp[]
    ): Promise<void> {
        // This would typically integrate with your notification service to send the digest
        // For now, we'll just log it
        // this.logger.debug(
        //     `Daily digest for ${assigneeId}: ${followUps.length} follow-ups scheduled today`
        // );

        // You could extend the NotificationService to handle digest emails
        // await this.notificationService.sendDailyFollowUpDigest(assigneeId, followUps);
    }
}
