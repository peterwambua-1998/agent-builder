import {
    Injectable,
    NotFoundException,
    BadRequestException
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { LeadFollowUp, FollowUpStatus } from '../models/lead-follow-up.model';
import { Lead } from '../models/lead.model';
import { CreateFollowUpDto } from '../dto/create-follow-up.dto';
import { UpdateFollowUpDto } from '../dto/update-follow-up.dto';
import { FollowUpFiltersDto } from '../dto/follow-up-filters.dto';
import { LeadActivityService } from './lead-activity.service';
import { NotificationService } from './notification.service';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Op } from 'sequelize';

@Injectable()
export class LeadFollowUpService {
    constructor(
        @InjectModel(LeadFollowUp)
        private readonly followUpModel: typeof LeadFollowUp,
        @InjectModel(Lead)
        private readonly leadModel: typeof Lead,
        private readonly activityService: LeadActivityService,
        private readonly notificationService: NotificationService,
        private readonly eventEmitter: EventEmitter2
    ) {}

    async create(
        createFollowUpDto: CreateFollowUpDto,
        createdBy: string
    ): Promise<LeadFollowUp> {
        // Verify lead exists
        const lead = await this.leadModel.findByPk(createFollowUpDto.leadId);
        if (!lead) {
            throw new NotFoundException(
                `Lead with ID ${createFollowUpDto.leadId} not found`
            );
        }

        // Validate scheduled date is in the future
        const scheduledDate = new Date(createFollowUpDto.scheduledDate);
        if (scheduledDate <= new Date()) {
            throw new BadRequestException(
                'Scheduled date must be in the future'
            );
        }

        const followUp = await this.followUpModel.create({
            ...createFollowUpDto,
            scheduledDate,
            createdBy
        });

        // Update lead's next follow-up date
        await lead.update({ nextFollowUpAt: scheduledDate });

        let dateTimeDesc = `${new Date(followUp.scheduledDate).toLocaleDateString()} at ${new Date(followUp.scheduledDate).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`;

        // Create activity
        await this.activityService.createActivity({
            leadId: createFollowUpDto.leadId,
            type: 'TASK',
            title: `Follow-up scheduled via ${createFollowUpDto.channel}`,
            description: `Follow-up scheduled for ${dateTimeDesc} with ${createFollowUpDto.priority} priority`,
            metadata: {
                followUpId: followUp.id,
                channel: createFollowUpDto.channel,
                scheduledDate: scheduledDate,
                assignedTo: createFollowUpDto.assignedTo
            },
            performedBy: createdBy,
            isAutomated: false
        });

        // Schedule reminder if specified
        if (createFollowUpDto.reminderMinutes) {
            await this.scheduleReminder(followUp);
        }

        // Notify assigned agent
        await this.notificationService.notifyFollowUpAssigned(
            followUp,
            createdBy
        );

        // Emit event
        this.eventEmitter.emit('followup.created', { followUp, createdBy });

        return followUp.reload({ include: [Lead] });
    }

    async findAll(filters: FollowUpFiltersDto): Promise<{
        data: LeadFollowUp[];
        total: number;
        page: number;
        pages: number;
    }> {
        const {
            page = 1,
            limit = 10,
            sortBy = 'scheduledDate',
            sortOrder = 'ASC',
            ...filterParams
        } = filters;
        const offset = (page - 1) * limit;

        const where: any = {};

        // Build where conditions
        if (filterParams.leadId) where.leadId = filterParams.leadId;
        if (filterParams.assignedTo) where.assignedTo = filterParams.assignedTo;
        if (filterParams.channel) where.channel = filterParams.channel;
        if (filterParams.priority) where.priority = filterParams.priority;
        if (filterParams.status) where.status = filterParams.status;

        if (filterParams.scheduledAfter || filterParams.scheduledBefore) {
            where.scheduledDate = {};
            if (filterParams.scheduledAfter) {
                where.scheduledDate[Op.gte] = new Date(
                    filterParams.scheduledAfter
                );
            }
            if (filterParams.scheduledBefore) {
                where.scheduledDate[Op.lte] = new Date(
                    filterParams.scheduledBefore
                );
            }
        }

        const { count, rows } = await this.followUpModel.findAndCountAll({
            where,
            offset,
            limit,
            order: [[sortBy, sortOrder]],
            include: [
                {
                    model: Lead,
                    attributes: [
                        'id',
                        'potentialClientId',
                        'potentialContactId',
                        'existingClientId',
                        'existingContactId',
                        'newContactData',
                        'status',
                        'source'
                    ]
                }
            ],
            distinct: true
        });

        return {
            data: rows,
            total: count,
            page,
            pages: Math.ceil(count / limit)
        };
    }

    async findOne(id: string): Promise<LeadFollowUp> {
        const followUp = await this.followUpModel.findByPk(id, {
            include: [
                {
                    model: Lead,
                    attributes: [
                        'id',
                        'potentialClientId',
                        'potentialContactId',
                        'existingClientId',
                        'existingContactId',
                        'newContactData',
                        'status',
                        'source'
                    ]
                }
            ]
        });

        if (!followUp) {
            throw new NotFoundException(`Follow-up with ID ${id} not found`);
        }

        return followUp;
    }

    async update(
        id: string,
        updateFollowUpDto: UpdateFollowUpDto,
        userId: string
    ): Promise<LeadFollowUp> {
        const followUp = await this.findOne(id);
        const previousStatus = followUp.status;

        // If scheduling date is being updated, validate it's in the future
        if (updateFollowUpDto.scheduledDate) {
            const scheduledDate = new Date(updateFollowUpDto.scheduledDate);
            if (scheduledDate <= new Date()) {
                throw new BadRequestException(
                    'Scheduled date must be in the future'
                );
            }
        }

        // Handle status changes
        const updateData: any = { ...updateFollowUpDto };
        if (
            updateFollowUpDto.status &&
            updateFollowUpDto.status !== previousStatus
        ) {
            if (updateFollowUpDto.status === FollowUpStatus.COMPLETED) {
                updateData.completedAt = new Date();
            }
        }

        await followUp.update(updateData);

        // Create activity for status change
        if (
            updateFollowUpDto.status &&
            updateFollowUpDto.status !== previousStatus
        ) {
            await this.activityService.createActivity({
                leadId: followUp.leadId,
                type: 'STATUS_CHANGE',
                title: `Follow-up status updated`,
                description: `Follow-up status changed from ${previousStatus} to ${updateFollowUpDto.status}`,
                metadata: {
                    followUpId: followUp.id,
                    previousStatus,
                    newStatus: updateFollowUpDto.status
                },
                performedBy: userId,
                isAutomated: false
            });

            // If completed, create completion activity
            if (updateFollowUpDto.status === FollowUpStatus.COMPLETED) {
                await this.activityService.createActivity({
                    leadId: followUp.leadId,
                    type: followUp.channel,
                    title: `Follow-up completed via ${followUp.channel}`,
                    description:
                        updateFollowUpDto.completionNotes ||
                        'Follow-up completed',
                    metadata: {
                        followUpId: followUp.id,
                        channel: followUp.channel,
                        outcome: updateFollowUpDto.completionNotes
                    },
                    performedBy: userId,
                    isAutomated: false
                });
            }
        }

        // Emit event
        this.eventEmitter.emit('followup.updated', {
            followUp,
            userId,
            changes: updateFollowUpDto
        });

        return followUp.reload({ include: [Lead] });
    }

    async remove(id: string, userId: string): Promise<void> {
        const followUp = await this.findOne(id);
        await followUp.destroy();

        // Create activity
        await this.activityService.createActivity({
            leadId: followUp.leadId,
            type: 'NOTE',
            title: 'Follow-up cancelled',
            description: `Scheduled follow-up via ${followUp.channel} was cancelled`,
            metadata: {
                followUpId: followUp.id,
                channel: followUp.channel,
                scheduledDate: followUp.scheduledDate
            },
            performedBy: userId,
            isAutomated: false
        });

        // Emit event
        this.eventEmitter.emit('followup.deleted', {
            followUpId: id,
            leadId: followUp.leadId,
            userId
        });
    }

    async getUpcomingFollowUps(
        assignedTo?: string,
        hours: number = 24
    ): Promise<LeadFollowUp[]> {
        const now = new Date();
        const futureTime = new Date(now.getTime() + hours * 60 * 60 * 1000);

        const where: any = {
            status: FollowUpStatus.SCHEDULED,
            scheduledDate: {
                [Op.gte]: now,
                [Op.lte]: futureTime
            }
        };

        if (assignedTo) {
            where.assignedTo = assignedTo;
        }

        return this.followUpModel.findAll({
            where,
            include: [
                {
                    model: Lead,
                    attributes: [
                        'id',
                        'potentialClientId',
                        'potentialContactId',
                        'existingClientId',
                        'existingContactId',
                        'newContactData',
                        'status',
                        'source'
                    ]
                }
            ],
            order: [['scheduledDate', 'ASC']]
        });
    }

    async getOverdueFollowUps(assignedTo?: string): Promise<LeadFollowUp[]> {
        const now = new Date();

        const where: any = {
            status: FollowUpStatus.SCHEDULED,
            scheduledDate: {
                [Op.lt]: now
            }
        };

        if (assignedTo) {
            where.assignedTo = assignedTo;
        }

        return this.followUpModel.findAll({
            where,
            include: [
                {
                    model: Lead,
                    attributes: [
                        'id',
                        'potentialClientId',
                        'potentialContactId',
                        'existingClientId',
                        'existingContactId',
                        'newContactData',
                        'status',
                        'source'
                    ]
                }
            ],
            order: [['scheduledDate', 'ASC']]
        });
    }

    async markAsCompleted(
        id: string,
        userId: string,
        completionNotes?: string,
        actualOutcome?: string
    ): Promise<LeadFollowUp> {
        const followUp = await this.findOne(id);

        const updateData: any = {
            status: FollowUpStatus.COMPLETED,
            completedAt: new Date(),
            completionNotes,
            metadata: {
                ...followUp.metadata,
                actualOutcome
            }
        };

        return this.update(id, updateData, userId);
    }

    async scheduleReminder(followUp: LeadFollowUp): Promise<void> {
        if (!followUp.reminderMinutes) return;

        const reminderTime = new Date(
            followUp.scheduledDate.getTime() -
                followUp.reminderMinutes * 60 * 1000
        );

        // In a real implementation, you would use a job queue like Bull or Agenda
        // For now, we'll emit an event that can be handled by a scheduler
        this.eventEmitter.emit('followup.reminder.schedule', {
            followUpId: followUp.id,
            reminderTime,
            assignedTo: followUp.assignedTo
        });
    }

    async sendReminder(followUpId: string): Promise<void> {
        const followUp = await this.findOne(followUpId);

        if (followUp.status !== FollowUpStatus.SCHEDULED) {
            return; // Don't send reminder if follow-up is not scheduled
        }

        await this.notificationService.sendFollowUpReminder(followUp);

        // Update metadata to mark reminder as sent
        await followUp.update({
            metadata: {
                ...followUp.metadata,
                reminderSent: true,
                reminderSentAt: new Date()
            }
        });

        this.eventEmitter.emit('followup.reminder.sent', { followUp });
    }

    async getFollowUpStats(assignedTo?: string): Promise<{
        total: number;
        scheduled: number;
        completed: number;
        overdue: number;
        upcoming24h: number;
        byChannel: Record<string, number>;
        byPriority: Record<string, number>;
    }> {
        const where: any = {};
        if (assignedTo) {
            where.assignedTo = assignedTo;
        }

        const now = new Date();
        const next24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);

        const [
            total,
            scheduled,
            completed,
            overdue,
            upcoming24h,
            allFollowUps
        ] = await Promise.all([
            this.followUpModel.count({ where }),
            this.followUpModel.count({
                where: { ...where, status: FollowUpStatus.SCHEDULED }
            }),
            this.followUpModel.count({
                where: { ...where, status: FollowUpStatus.COMPLETED }
            }),
            this.followUpModel.count({
                where: {
                    ...where,
                    status: FollowUpStatus.SCHEDULED,
                    scheduledDate: { [Op.lt]: now }
                }
            }),
            this.followUpModel.count({
                where: {
                    ...where,
                    status: FollowUpStatus.SCHEDULED,
                    scheduledDate: { [Op.gte]: now, [Op.lte]: next24h }
                }
            }),
            this.followUpModel.findAll({ where })
        ]);

        const byChannel = allFollowUps.reduce(
            (acc, followUp) => {
                acc[followUp.channel] = (acc[followUp.channel] || 0) + 1;
                return acc;
            },
            {} as Record<string, number>
        );

        const byPriority = allFollowUps.reduce(
            (acc, followUp) => {
                acc[followUp.priority] = (acc[followUp.priority] || 0) + 1;
                return acc;
            },
            {} as Record<string, number>
        );

        return {
            total,
            scheduled,
            completed,
            overdue,
            upcoming24h,
            byChannel,
            byPriority
        };
    }
}
