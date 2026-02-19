import {
    Injectable,
    Logger,
    UnauthorizedException,
    InternalServerErrorException,
    NotFoundException
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { ScheduledEventModel } from '../models';
import { Queue } from 'bullmq';
import { InjectQueue } from '@nestjs/bullmq';
import {
    CreateScheduleEventDTO,
    UpdateScheduleEventDTO,
    UpdateEventStatusDTO,
    EventStatus
} from '../dto';
import { Op } from 'sequelize';

@Injectable()
export class ScheduleEventService {
    private readonly logger = new Logger(ScheduleEventService.name);

    constructor(
        @InjectQueue('schedule-event-queue')
        private readonly scheduleQueue: Queue,
        @InjectModel(ScheduledEventModel)
        private scheduledEventModel: typeof ScheduledEventModel
    ) {}

    async createScheduledEvent(
        createDto: CreateScheduleEventDTO
    ): Promise<ScheduledEventModel> {
        try {
            this.logger.debug('Creating scheduled event with data:', createDto);
            const event = await this.scheduledEventModel.create({
                ...createDto
            });
            return event;
        } catch (error) {
            this.logger.error('Failed to create scheduled event', error);
            throw new InternalServerErrorException(error.message);
        }
    }

    async getScheduledEventById(id: string): Promise<ScheduledEventModel> {
        try {
            const event = await this.scheduledEventModel.findByPk(id);
            if (!event) {
                throw new UnauthorizedException(
                    `Scheduled event with id ${id} not found`
                );
            }
            return event;
        } catch (error) {
            this.logger.error(
                `Failed to get scheduled event id=${id}`,
                error.stack
            );
            throw new InternalServerErrorException(
                'Failed to get scheduled event'
            );
        }
    }

    async duplicateScheduledEvent(eventId: string, userId: string) {
        try {
            const originalEvent = await this.getScheduledEventById(eventId);

            if (originalEvent.userId !== userId) {
                throw new UnauthorizedException(
                    'You cannot duplicate an event that is not yours.'
                );
            }

            const { id, createdAt, updatedAt, ...eventData } =
                originalEvent.get(); // exclude PK and timestamps

            // Optional: update scheduledTime if provided, else keep the original
            const scheduledTimeToUse = eventData.scheduledTime;
            const postType = eventData.postType || 'draft';

            console.log(scheduledTimeToUse, '...............44444444444');

            // 3. Use schedulePosting to handle queue and saving
            const duplicatedEvent = await this.schedulePosting({
                userId: eventData.userId,
                payload: eventData.payload,
                scheduledTime: scheduledTimeToUse,
                eventType: eventData.eventType,
                postType,
                userEmail: eventData.userEmail,
                displayName: eventData.displayName
            });

            return duplicatedEvent;
        } catch (error) {
            this.logger.error(
                `Failed to duplicate event id=${eventId}`,
                error.stack
            );
            throw new InternalServerErrorException(
                'Failed to duplicate scheduled event'
            );
        }
    }

    async getScheduledEventsByMonth(
        userId: string,
        month: number = new Date().getMonth(), // default: current month (0-11)
        year: number = new Date().getFullYear() // default: current year
    ): Promise<ScheduledEventModel[]> {
        try {
            const jsMonth = month - 1;
            const startOfMonth = new Date(year, jsMonth, 1).getTime();
            const endOfMonth = new Date(
                year,
                jsMonth + 1,
                0,
                23,
                59,
                59,
                999
            ).getTime();

            const events = await this.scheduledEventModel.findAll({
                where: {
                    userId,
                    scheduledTime: {
                        [Op.between]: [startOfMonth, endOfMonth]
                    }
                },
                order: [['scheduledTime', 'ASC']]
            });

            return events;
        } catch (error) {
            this.logger.error(
                `Failed to get scheduled events for userId=${userId} in ${month + 1}/${year}`,
                error.stack
            );
            throw new InternalServerErrorException(
                'Failed to get scheduled events'
            );
        }
    }

    async getScheduledEventByUserId(
        userId: string,
        page: number = 1,
        pageSize: number = 10
    ): Promise<{
        events: ScheduledEventModel[];
        total: number;
        page: number;
        pageSize: number;
    }> {
        try {
            const offset = (page - 1) * pageSize;
            const { rows: events, count: total } =
                await this.scheduledEventModel.findAndCountAll({
                    where: { userId },
                    limit: pageSize,
                    offset,
                    order: [['createdAt', 'DESC']]
                });
            return { events, total, page, pageSize };
        } catch (error) {
            this.logger.error(
                `Failed to get scheduled events for userId=${userId}`,
                error.stack
            );
            throw new InternalServerErrorException(
                'Failed to get scheduled events'
            );
        }
    }

    async updateScheduledEvent(
        id: number,
        updateDto: UpdateScheduleEventDTO
    ): Promise<ScheduledEventModel> {
        try {
            const event = await this.scheduledEventModel.findByPk(id);
            if (!event)
                throw new NotFoundException(
                    `Scheduled event with id ${id} not found`
                );
            console.log(updateDto);
            this.logger.debug(
                `Updating scheduled event ${id} with data:`,
                updateDto
            );

            await event.update(updateDto);

            const newPostType = updateDto.postType || event.postType;
            const newScheduledTime = updateDto.scheduledTime
                ? new Date(updateDto.scheduledTime).getTime()
                : event.scheduledTime;

            const existingJob = await this.scheduleQueue.getJob(
                event.id.toString()
            );

            const postTypeHandlers: Record<
                string,
                (
                    event: any,
                    existingJob: any,
                    newScheduledTime?: number
                ) => Promise<void>
            > = {
                draft: this.handleDraftEvent.bind(this),
                published: this.handlePublishedEvent.bind(this),
                scheduled: this.handleScheduledEvent.bind(this)
            };

            const handler = postTypeHandlers[newPostType];

            if (handler) {
                await handler(event, existingJob, newScheduledTime);
            } else {
                this.logger.warn(`Unknown post type: ${newPostType}`);
            }

            return event;
        } catch (error) {
            this.logger.error(
                `Failed to update scheduled event id=${id}`,
                error.stack
            );
            throw new InternalServerErrorException(
                'Failed to update scheduled event'
            );
        }
    }

    // update the status of the scheduled event to 'completed' or 'failed'
    async updateScheduledEventStatus(
        id: string,
        statusDto: any
    ): Promise<ScheduledEventModel> {
        try {
            const event = await this.scheduledEventModel.findByPk(id);
            if (!event) {
                throw new NotFoundException(
                    `Scheduled event with id ${id} not found`
                );
            }

            this.logger.debug(
                `Updating status of event ${id} to ${statusDto.status}`
            );
            await event.update({
                status: statusDto.status,
                errorInfo: statusDto.errorMsg,
                postType: 'published'
            });
            return event;
        } catch (error) {
            this.logger.error(
                `Failed to update status of scheduled event id=${id}`,
                error.stack
            );
            throw new InternalServerErrorException(
                'Failed to update status of scheduled event'
            );
        }
    }

    async deleteScheduledEvent(id: string, userId: string): Promise<string> {
        try {
            const event = await this.scheduledEventModel.findByPk(id);
            if (!event)
                throw new NotFoundException(
                    `Scheduled event with id ${id} not found`
                );
            if (event.userId !== userId) {
                throw new UnauthorizedException(
                    `Scheduled event with id ${id} does not belong to user ${userId}`
                );
            }
            const job = await this.scheduleQueue.getJob(id);
            if (job) {
                await job.remove();
                this.logger.log(`Removed job with id=${id} from queue`);
            }
            await event.destroy();
            return 'deleted successfully';
        } catch (error) {
            this.logger.error(
                `Failed to delete scheduled event id=${id}`,
                error.stack
            );
            throw new InternalServerErrorException(
                'Failed to delete scheduled event'
            );
        }
    }

    async scheduleVideoPosting(
        userId: string,
        payload: Record<string, any>,
        scheduledTime: number,
        eventType: string,
        postType: string,
        userEmail?: string,
        displayName?: string
    ): Promise<string> {
        return this.schedulePosting({
            userId,
            payload,
            scheduledTime,
            eventType,
            userEmail,
            displayName,
            postType
        });
    }

    async scheduleEmailPosting(
        userId: string,
        payload: Record<string, any>,
        scheduledTime: number,
        eventType: string,
        postType: string,
        userEmail: string
    ): Promise<string> {
        return this.schedulePosting({
            userId,
            payload,
            scheduledTime,
            eventType,
            userEmail,
            postType
        });
    }

    async schedulePosting({
        userId,
        payload,
        scheduledTime,
        eventType,
        userEmail,
        displayName,
        postType,
        attempts = 3
    }: {
        userId: string;
        payload: Record<string, any>;
        scheduledTime: number;
        postType: string;
        eventType: string;
        userEmail?: string;
        displayName?: string;
        attempts?: number;
    }): Promise<string> {
        // Handle drafts first — no queue, just save
        if (postType === 'draft') {
            await this.createScheduledEvent({
                userId,
                displayName,
                eventType,
                payload,
                userEmail,
                postType
            });

            return 'Post saved as draft successfully!';
        }

        // Normalize date & calculate delay
        let scheduledMilliseconds: number;

        if (typeof scheduledTime === 'number') {
            // If it's a number and reasonably large (timestamp in ms)
            scheduledMilliseconds = scheduledTime;
        } else if (!isNaN(Number(scheduledTime))) {
            // If it's a string representing a number
            scheduledMilliseconds = Number(scheduledTime);
        } else {
            // Otherwise, treat it as a date string
            scheduledMilliseconds = new Date(scheduledTime).getTime();
        }
        let delay = Math.max(0, scheduledMilliseconds - Date.now());

        // If published immediately, set delay = 0
        if (postType === 'published') {
            delay = 0;
            scheduledMilliseconds = Date.now();
        }

        // Create event
        const event = await this.createScheduledEvent({
            userId,
            displayName,
            eventType,
            payload,
            userEmail,
            scheduledTime: scheduledMilliseconds,
            postType
        });

        this.logger?.debug?.(
            `Scheduling event ${event.id} with delay ${delay} ms`
        );

        // Prepare job data
        const jobData = {
            userId,
            ...payload,
            eventId: event.id,
            ...(userEmail ? { userEmail } : {}),
            ...(displayName ? { displayName } : {})
        };

        // Schedule job (even if delay = 0, it will execute immediately)
        await this.scheduleQueue.add(eventType, jobData, {
            jobId: event.id,
            delay,
            attempts,
            backoff: {
                type: 'exponential',
                delay: 60000 // retry every 1 min
            },
            removeOnComplete: true,
            removeOnFail: false
        });

        const messageMap: Record<string, string> = {
            published: 'Post published successfully!',
            scheduled: 'Post scheduled successfully!'
        };

        return messageMap[postType] || `Scheduled event with ID ${event.id}`;
    }

    private async handleDraftEvent(
        event: ScheduledEventModel,
        existingJob?: any
    ) {
        if (existingJob) {
            await existingJob.remove();
            this.logger.debug(
                `Removed scheduled job for draft post id=${event.id}`
            );
        }
    }

    private async handlePublishedEvent(
        event: ScheduledEventModel,
        existingJob?: any
    ) {
        if (existingJob) {
            await existingJob.remove();
            this.logger.debug(
                `Removed scheduled job for published post id=${event.id}`
            );
        }

        await this.addToQueue(event, 0);
        this.logger.debug(`Immediately published event id=${event.id}`);
    }

    private async handleScheduledEvent(
        event: ScheduledEventModel,
        existingJob: any,
        newScheduledTime: number
    ) {
        if (existingJob) {
            await existingJob.remove();
            this.logger.debug(
                `Removed old job before rescheduling event id=${event.id}`
            );
        }

        const delay = Math.max(0, newScheduledTime - Date.now());
        await this.addToQueue(event, delay);

        this.logger.debug(
            `Rescheduled event ${event.id} to run in ${delay} ms`
        );
    }

    private async addToQueue(event: ScheduledEventModel, delay: number) {
        await this.scheduleQueue.add(
            event.eventType,
            {
                userId: event.userId,
                ...event.payload,
                eventId: event.id,
                ...(event.userEmail ? { userEmail: event.userEmail } : {})
            },
            {
                jobId: event.id.toString(),
                delay,
                attempts: 3,
                backoff: {
                    type: 'exponential',
                    delay: 60000
                },
                removeOnComplete: true,
                removeOnFail: false
            }
        );
    }
}
