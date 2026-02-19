import { Controller, Body, Post, Get, Param } from '@nestjs/common';
import { ScheduleEventService } from '../service/schedule-event.service';
import { MessagePattern, Payload } from '@nestjs/microservices';
import * as fs from 'fs/promises';
import * as path from 'path';
import { v4 as uuidv4 } from 'uuid';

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

    @MessagePattern('schedule.videoPost')
    async handleScheduleEvent(
        @Payload()
        data: {
            userId: string;
            payload: {
                userId: string;
                title: string;
                file: Express.Multer.File;
                privacyLevel?: string;
                tags?: string;
                description?: string;
            };
            scheduledTime: number;
            eventTypes: string[];
        }
    ) {
        const { userId, payload, scheduledTime, eventTypes } = data;
        const { file } = payload as any;
        if (!file) {
            throw new Error('No file provided');
        }

        // Create uploads folder if not exists
        const serviceFolder = path.join(process.cwd(), 'uploads');
        await fs.mkdir(serviceFolder, { recursive: true });

        // Generate a unique filename with same extension
        const ext = path.extname(file.originalname) || '.bin';
        const tempPath = path.join(serviceFolder, `${uuidv4()}${ext}`);

        await fs.writeFile(tempPath, Buffer.from(file.buffer));
        payload.file = tempPath as any;
        return await Promise.all(
            eventTypes.map((eventType) => {
                return this.scheduleEventService.scheduleVideoPosting(
                    userId,
                    payload,
                    scheduledTime,
                    eventType
                );
            })
        );
    }
}
