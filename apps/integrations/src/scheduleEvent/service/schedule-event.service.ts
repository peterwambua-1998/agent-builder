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
            this.logger.error('Failed to create scheduled event', error.stack);
            throw new InternalServerErrorException(
                'Failed to create scheduled event'
            );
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
            if (!event) {
                throw new NotFoundException(
                    `Scheduled event with id ${id} not found`
                );
            }

            this.logger.debug(
                `Updating scheduled event ${id} with data:`,
                updateDto
            );
            await event.update(updateDto);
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
        id: number,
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
                errorInfo: statusDto.errorMsg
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
        payload: { [key: string]: any }, // Use an index signature to allow 'tags'
        scheduledTime: number,
        eventType: string = 'tiktok-post'
    ): Promise<string> {
        const isoString = new Date(scheduledTime).toISOString();
        const dateObject = new Date(isoString);
        const ScheduledMilliseconds = dateObject.getTime();

        const event = await this.createScheduledEvent({
            userId,
            eventType,
            payload,
            scheduledTime: ScheduledMilliseconds
        });

        console.log(payload, '222222222222222222222');

        const delay = Math.max(0, ScheduledMilliseconds - Date.now());

        console.log(`Scheduling event ${event.id} to run in ${delay} ms`);
        // Add job to BullMQ
        await this.scheduleQueue.add(
            eventType,
            {
                userId,
                ...payload,
                eventId: event.id
            },
            {
                jobId: event.id,
                delay,
                attempts: 3,
                backoff: {
                    type: 'exponential',
                    delay: 60000 // 1 minute
                },
                removeOnComplete: true,
                removeOnFail: false
            }
        );

        return `Scheduled event with ID ${event.id} to be processed in ${delay} ms`;
    }
}
