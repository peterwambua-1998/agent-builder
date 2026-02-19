import { Controller, Body, Post, Get, Param } from '@nestjs/common';
import { ScheduleEventService } from '../service/schedule-event.service';
import { MessagePattern, Payload } from '@nestjs/microservices';
import * as fs from 'fs/promises';
import * as path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { UpdateScheduleEventDTO } from '../dto';
import { ExceptionsHandler } from '@nestjs/core/exceptions/exceptions-handler';
import { EventBuilder } from 'telegram/events/common';

@Controller()
export class ScheduleEventController {
    constructor(private readonly scheduleEventService: ScheduleEventService) {}

    @MessagePattern('schedule.fetchEvents')
    async fetchScheduledEvents(
        @Payload() data: { userId: string; page?: number; pageSize?: number }
    ) {
        return this.scheduleEventService.getScheduledEventByUserId(
            data.userId,
            data.page,
            data.pageSize
        );
    }

    @MessagePattern('delete.scheduledEvent')
    async deleteScheduledEvent(
        @Payload() data: { eventId: string; userId: string }
    ) {
        return this.scheduleEventService.deleteScheduledEvent(
            data.eventId,
            data.userId
        );
    }

    @MessagePattern('schedule.fetchEventsByMonth')
    async fetchScheduledEventsByMonth(
        @Payload() data: { userId: string; month?: number; year?: number }
    ) {
        return this.scheduleEventService.getScheduledEventsByMonth(
            data.userId,
            data.month,
            data.year
        );
    }

    @MessagePattern('duplicate.scheduleEvent')
    async duplicateEvent(@Payload() data: { eventId: string; userId: string }) {
        return await this.scheduleEventService.duplicateScheduledEvent(
            data.eventId,
            data.userId
        );
    }

    @MessagePattern('schedule.videoPost')
    async handleScheduleEvent(
        @Payload()
        data: {
            userId: string;
            payload: {
                userId: string;
                title: string;
                file: string; // ✅ only path now
                privacyLevel?: string;
                tags?: string[];
                description?: string;
            };
            scheduledTime: number;
            eventTypes: string[];
            postType: string;
            userEmail: string;
            displayName: string;
        }
    ) {
        const {
            userId,
            payload,
            scheduledTime,
            eventTypes,
            postType,
            userEmail,
            displayName
        } = data;

        const fileExists = await fs
            .access(payload.file)
            .then(() => true)
            .catch(() => false);

        if (!fileExists) {
            throw new Error(`File not found: ${payload.file}`);
        }

        console.log('data', data);

        const allEvents = await Promise.all(
            eventTypes.map((eventType) =>
                this.scheduleEventService.scheduleVideoPosting(
                    userId,
                    payload,
                    scheduledTime,
                    eventType,
                    postType,
                    userEmail,
                    displayName
                )
            )
        );

        return `${eventTypes.length} scheduled`;
    }

    @MessagePattern('schedule.emailSend')
    async handleEmailSend(
        @Payload()
        data: {
            userEmail: string;
            userId: string;
            payload: {
                attachments?: Express.Multer.File[];
                to: string;
                subject: string;
                body: string;
            };
            scheduledTime: number;
            eventType: string;
            postType: string;
        }
    ) {
        const {
            userId,
            payload,
            scheduledTime,
            eventType,
            userEmail,
            postType
        } = data;
        const attachments = payload.attachments || [];
        if (attachments.length > 0) {
            const uploadDir = path.join(
                process.cwd(),
                'socialMedia',
                'attachments'
            );
            await fs.mkdir(uploadDir, { recursive: true });

            // Use Promise.all with map to handle file writes concurrently
            const savedAttachments = await Promise.all(
                attachments.map(async (file) => {
                    const uniqueName = `${uuidv4()}_${file.originalname}`;
                    const tempPath = path.join(uploadDir, uniqueName);

                    await fs.writeFile(tempPath, Buffer.from(file.buffer));
                    return tempPath; // Only store the path
                })
            );

            payload.attachments = savedAttachments as any;
        }

        // Replace buffers with saved attachment metadata

        // Schedule the email with preserved file info
        await this.scheduleEventService.scheduleEmailPosting(
            userId,
            payload,
            scheduledTime,
            eventType,
            postType,
            userEmail
        );

        return 'scheduled';
    }

    @MessagePattern('update.scheduled_event')
    async handleUpdateScheduledEvent(
        @Payload() data: { id: number; updateDto: UpdateScheduleEventDTO }
    ) {
        const { id, updateDto } = data;

        await this.scheduleEventService.updateScheduledEvent(id, updateDto);
        return 'Update successful';
    }
}
