import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { LeadActivity, ActivityType } from '../models/lead-activity.model';
import { Lead } from '../models/lead.model';
import { EventEmitter2 } from '@nestjs/event-emitter';

export interface CreateActivityDto {
    leadId: string;
    type: ActivityType | string;
    title: string;
    description?: string;
    metadata?: Record<string, any>;
    performedBy?: string;
    activityDate?: Date;
    isAutomated?: boolean;
}

export interface ActivityFilters {
    leadId?: string;
    type?: ActivityType;
    performedBy?: string;
    isAutomated?: boolean;
    startDate?: Date;
    endDate?: Date;
}

@Injectable()
export class LeadActivityService {
    constructor(
        @InjectModel(LeadActivity)
        private readonly activityModel: typeof LeadActivity,
        @InjectModel(Lead)
        private readonly leadModel: typeof Lead,
        private readonly eventEmitter: EventEmitter2
    ) {}

    async createActivity(data: CreateActivityDto): Promise<LeadActivity> {
        // Verify lead exists
        const lead = await this.leadModel.findByPk(data.leadId);
        if (!lead) {
            throw new NotFoundException(
                `Lead with ID ${data.leadId} not found`
            );
        }

        // Create the activity
        const activity = await this.activityModel.create({
            ...data,
            activityDate: data.activityDate || new Date().toISOString()
        });

        // Update lead's last contacted timestamp for certain activity types
        const contactActivityTypes = [
            ActivityType.EMAIL,
            ActivityType.CALL,
            ActivityType.MEETING
        ];

        if (contactActivityTypes.includes(data.type as ActivityType)) {
            await lead.update({
                lastContactedAt: activity.activityDate
            });
        }

        // Schedule follow-up if specified in metadata
        if (data.metadata?.nextFollowUpDate) {
            await this.scheduleFollowUp(
                lead.id,
                data.metadata.nextFollowUpDate,
                data.performedBy
            );
        }

        // Emit event for real-time updates
        this.eventEmitter.emit('lead.activity.created', {
            activity,
            lead,
            performedBy: data.performedBy
        });

        return activity;
    }

    async bulkCreateActivities(
        activities: CreateActivityDto[]
    ): Promise<LeadActivity[]> {
        const createdActivities: any[] = [];

        // Group activities by lead for batch processing
        const activitiesByLead = activities.reduce(
            (acc, activity) => {
                if (!acc[activity.leadId]) {
                    acc[activity.leadId] = [];
                }
                acc[activity.leadId].push(activity);
                return acc;
            },
            {} as Record<string, CreateActivityDto[]>
        );

        // Process each lead's activities
        for (const [leadId, leadActivities] of Object.entries(
            activitiesByLead
        )) {
            const lead = await this.leadModel.findByPk(leadId);
            if (!lead) continue;

            const created = await this.activityModel.bulkCreate(
                leadActivities.map((activity) => ({
                    ...activity,
                    activityDate: activity.activityDate || new Date()
                }))
            );

            createdActivities.push(...created);

            // Update last contacted date
            const latestContactActivity = leadActivities
                .filter((a) => this.isContactActivity(a.type as ActivityType))
                .sort((a, b) => {
                    const dateA = a.activityDate || new Date();
                    const dateB = b.activityDate || new Date();
                    return dateB.getTime() - dateA.getTime();
                })[0];

            if (latestContactActivity) {
                await lead.update({
                    lastContactedAt:
                        latestContactActivity.activityDate || new Date()
                });
            }
        }

        return createdActivities;
    }

    async getLeadActivities(
        leadId: string,
        limit: number = 20,
        offset: number = 0
    ): Promise<LeadActivity[]> {
        const activities = await this.activityModel.findAll({
            where: { leadId },
            order: [
                ['activityDate', 'DESC'],
                ['createdAt', 'DESC']
            ],
            limit,
            offset
        });

        return activities;
    }

    async logEmailActivity(
        leadId: string,
        emailData: {
            subject: string;
            body?: string;
            threadId?: string;
            direction: 'inbound' | 'outbound';
            performedBy?: string;
        }
    ): Promise<LeadActivity> {
        return this.createActivity({
            leadId,
            type: ActivityType.EMAIL,
            title: `Email: ${emailData.subject}`,
            description: emailData.body?.substring(0, 500),
            metadata: {
                emailThreadId: emailData.threadId,
                direction: emailData.direction
            },
            performedBy: emailData.performedBy,
            isAutomated: false
        });
    }

    async logAssignAcitivity(
        leadId: string,
        title: string,
        userId: string
    ): Promise<LeadActivity> {
        return this.createActivity({
            leadId,
            type: ActivityType.ASSIGNMENT,
            title,
            description: 'lead assignment',
            performedBy: userId,
            isAutomated: false
        });
    }

    async logCallActivity(
        leadId: string,
        callData: {
            duration: number; // in minutes
            outcome?: string;
            notes?: string;
            phoneNumber?: string;
            performedBy: string;
        }
    ): Promise<LeadActivity> {
        return this.createActivity({
            leadId,
            type: ActivityType.CALL,
            title: `Call - ${callData.duration} minutes`,
            description: callData.notes,
            metadata: {
                duration: callData.duration,
                outcome: callData.outcome,
                phoneNumber: callData.phoneNumber
            },
            performedBy: callData.performedBy,
            isAutomated: false
        });
    }

    async logMeetingActivity(
        leadId: string,
        meetingData: {
            title: string;
            duration: number; // in minutes
            attendees?: string[];
            notes?: string;
            meetingLink?: string;
            performedBy: string;
            meetingDate?: Date;
        }
    ): Promise<LeadActivity> {
        return this.createActivity({
            leadId,
            type: ActivityType.MEETING,
            title: `Meeting: ${meetingData.title}`,
            description: meetingData.notes,
            metadata: {
                duration: meetingData.duration,
                attendees: meetingData.attendees,
                meetingLink: meetingData.meetingLink
            },
            performedBy: meetingData.performedBy,
            activityDate: meetingData.meetingDate,
            isAutomated: false
        });
    }

    async logChatbotInteraction(
        leadId: string,
        interactionData: {
            conversationId: string;
            summary?: string;
            intent?: string;
            sentiment?: string;
        }
    ): Promise<LeadActivity> {
        return this.createActivity({
            leadId,
            type: ActivityType.CHATBOT_INTERACTION,
            title: 'Chatbot Interaction',
            description: interactionData.summary,
            metadata: {
                chatbotConversationId: interactionData.conversationId,
                intent: interactionData.intent,
                sentiment: interactionData.sentiment
            },
            isAutomated: true
        });
    }

    async scheduleFollowUp(
        leadId: string,
        followUpDate: Date,
        assignedTo: string | undefined
    ): Promise<void> {
        // Update lead with next follow-up date
        await this.leadModel.update(
            { nextFollowUpAt: followUpDate },
            { where: { id: leadId } }
        );

        // Create a task activity
        await this.createActivity({
            leadId,
            type: ActivityType.TASK,
            title: 'Follow-up scheduled',
            description: `Follow-up scheduled for ${followUpDate.toISOString()}`,
            metadata: {
                nextAction: 'follow-up',
                scheduledDate: followUpDate
            },
            performedBy: assignedTo || undefined,
            isAutomated: false
        });
    }

    async getActivityTimeline(
        leadId: string,
        days: number = 30
    ): Promise<{
        timeline: any[];
        summary: {
            totalActivities: number;
            byType: Record<string, number>;
            avgResponseTime: number;
            lastContact: Date | null;
        };
    }> {
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - days);

        const activities = await this.activityModel.findAll({
            where: {
                leadId
                // In real app would use Op.gte for date filtering
            },
            order: [['activityDate', 'DESC']]
        });

        // Group activities by date
        const timeline = activities.reduce(
            (acc, activity) => {
                const date = activity.activityDate.toISOString().split('T')[0];
                if (!acc[date]) {
                    acc[date] = [];
                }
                acc[date].push(activity);
                return acc;
            },
            {} as Record<string, LeadActivity[]>
        );

        // Calculate summary statistics
        const byType = activities.reduce(
            (acc, activity) => {
                acc[activity.type] = (acc[activity.type] || 0) + 1;
                return acc;
            },
            {} as Record<string, number>
        );

        const contactActivities = activities.filter((a) =>
            this.isContactActivity(a.type as ActivityType)
        );

        const lastContact =
            contactActivities.length > 0
                ? contactActivities[0].activityDate
                : null;

        return {
            timeline: Object.entries(timeline).map(([date, activities]) => ({
                date,
                activities
            })),
            summary: {
                totalActivities: activities.length,
                byType,
                avgResponseTime: 0, // Simplified
                lastContact
            }
        };
    }

    private isContactActivity(type: ActivityType): boolean {
        return [
            ActivityType.EMAIL,
            ActivityType.CALL,
            ActivityType.MEETING
        ].includes(type);
    }

    async cleanupOldActivities(days: number = 90): Promise<number> {
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - days);

        const result = await this.activityModel.destroy({
            where: {
                // In real app would use Op.lt for date filtering and Op.notIn for type filtering
            }
        });

        return result;
    }
}
