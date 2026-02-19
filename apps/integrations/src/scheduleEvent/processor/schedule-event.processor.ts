import { Job } from 'bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { Processor, WorkerHost, OnWorkerEvent } from '@nestjs/bullmq';
import { ScheduleEventService } from '../service/schedule-event.service';
import { TikTokVideoService } from '../../tiktok/services';
import { YoutubeService } from '../../google/youtube/services/youtube.service';
import { UpdateEventStatusDTO, EventStatus } from '../dto';

@Processor('schedule-event-queue', {
    concurrency: 3
})
@Injectable()
export class ScheduleEventProcessor extends WorkerHost {
    private readonly logger = new Logger(ScheduleEventProcessor.name);

    constructor(
        private readonly tikTokVideoService: TikTokVideoService,
        private readonly scheduleEventService: ScheduleEventService,
        private readonly youtubeService: YoutubeService
    ) {
        super();
    }

    private readonly jobHandlers: Record<string, (data: any) => Promise<any>> =
        {
            'tiktok-post': (data) => {
                this.logger.log(
                    `Processing TikTok post job for user: ${data.userId}`
                );
                return this.tikTokVideoService.postVideo(
                    data.userId,
                    data.title,
                    data.file
                );
            },
            'youtube-post': (data) => {
                this.logger.log(
                    `Processing YouTube post job for user: ${data.userId}`
                );
                return this.youtubeService.uploadVideo(
                    data.userId,
                    data.file,
                    data.title,
                    data.description,
                    'public',
                    data.tags
                );
            }
        };

    async process(job: Job<any>) {
        this.logger.log(`Processing job ${job.id} of type ${job.name}`);
        const handler = this.jobHandlers[job.name];

        if (!handler) {
            const errorMsg = `Unknown job type: ${job.name}`;
            this.logger.error(errorMsg);
            throw new Error(errorMsg);
        }

        try {
            return await handler(job.data);
        } catch (err) {
            this.logger.error(`Error processing job ${job.id}: ${err.message}`);
            throw err;
        }
    }

    @OnWorkerEvent('completed')
    async onCompleted(job: Job<any>, returnvalue: any) {
        this.logger.log(`Job ${job.id} completed successfully with result`);
        await this.scheduleEventService.updateScheduledEventStatus(
            job.data.eventId,
            { status: EventStatus.COMPLETED }
        );
    }

    @OnWorkerEvent('failed')
    async onFailed(job: Job<any>, err: any) {
        this.logger.error(`Job ${job.id} failed with error: ${err.message}`);

        await this.scheduleEventService.updateScheduledEventStatus(
            job.data.eventId,
            { status: EventStatus.FAILED, errorMsg: err.message }
        );
    }
}
