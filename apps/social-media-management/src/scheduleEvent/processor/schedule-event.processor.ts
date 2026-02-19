import { Job } from 'bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { Processor, WorkerHost, OnWorkerEvent } from '@nestjs/bullmq';
import { ScheduleEventService } from '../service/schedule-event.service';
import { TikTokVideoService } from '../../tiktok/service';
import { YoutubeVideoService } from '../../google/youtube/services';
import { UpdateEventStatusDTO, EventStatus } from '../dto';
import { GmailService } from '../../google/gmail/services/gmail.service';

@Processor('schedule-event-queue', {
    concurrency: 3
})
@Injectable()
export class ScheduleEventProcessor extends WorkerHost {
    private readonly logger = new Logger(ScheduleEventProcessor.name);

    constructor(
        private readonly tikTokVideoService: TikTokVideoService,
        private readonly scheduleEventService: ScheduleEventService,
        private readonly youtubeService: YoutubeVideoService,
        private readonly gmailService: GmailService
    ) {
        super();
    }

    stripHtml(html: string) {
        return html.replace(/<[^>]*>?/gm, '').trim();
    }

    private readonly jobHandlers: Record<string, (data: any) => Promise<any>> =
        {
            'tiktok-post': (data) => {
                this.logger.log(
                    `Processing TikTok post job for user: ${data.displayName}`
                );
                return this.tikTokVideoService.postVideo(
                    data.displayName,
                    this.stripHtml(data.title),
                    data.file
                );
            },
            'youtube-post': (data) => {
                this.logger.log(
                    `Processing YouTube post job for user: ${data.userEmail}`
                );

                const uploadVideoDto = {
                    userEmail: data.userEmail,
                    userId: data.userId, // ✅ Ensure userId is passed
                    title: this.stripHtml(data.title), // ✅ Strip HTML
                    description: this.stripHtml(data.description), // ✅ Strip HTML
                    filePath: data.file,
                    privacyStatus: data.privacyStatus ?? 'public',
                    tags: data.tags
                };

                return this.youtubeService.uploadVideo(uploadVideoDto);
            },
            'gmail-send': (data) => {
                this.logger.log(
                    `Processing Gmail send job for user: ${data.userEmail}`
                );

                return this.gmailService.sendEmail(
                    { email: data.userEmail },
                    data.to,
                    data.subject,
                    data.text,
                    data.attachments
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
        try {
            await this.scheduleEventService.updateScheduledEventStatus(
                job.data.eventId,
                { status: EventStatus.COMPLETED }
            );
        } catch (error) {
            this.logger.error(
                `Could not update event status for job ${job.id}: ${error.message}`
            );
        }
    }

    @OnWorkerEvent('failed')
    async onFailed(job: Job<any>, err: any) {
        this.logger.error(`Job ${job.id} failed with error: ${err.message}`);

        try {
            await this.scheduleEventService.updateScheduledEventStatus(
                job.data.eventId,
                { status: EventStatus.FAILED, errorMsg: err.message }
            );
        } catch (error) {
            this.logger.error(
                `Could not update event status for job ${job.id}: ${error.message}`
            );
        }
    }
}
