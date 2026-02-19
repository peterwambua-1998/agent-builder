import {
    Controller,
    Inject,
    Get,
    Delete,
    Post,
    Query,
    Body,
    UseInterceptors,
    UploadedFile,
    UseGuards,
    UploadedFiles,
    Patch,
    Param,
    BadRequestException
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { use } from 'passport';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { UserId } from './decorators/user.decorator';
import * as fs from 'fs/promises';
import * as fz from 'fs';
import * as path from 'path';
import { spawn } from 'child_process';
import ffprobe from 'ffprobe-static';

import { v4 as uuidv4 } from 'uuid';

@Controller('social-media')
export class SocialMediaGatewayController {
    constructor(
        @Inject('SOCIAL_MEDIA_MGT_SERVICE')
        private readonly socialMediaClient: ClientProxy
    ) {}

    @Get('getScheduled/events')
    async getUserEvents(
        @Query('userId') userId: string,
        @Query('page') page?: string,
        @Query('pageSize') pageSize?: string
    ) {
        return firstValueFrom(
            this.socialMediaClient.send('schedule.fetchEvents', {
                userId,
                page,
                pageSize
            })
        );
    }

    @Get('getScheduled/events-by-month')
    async getUserEventsByMonth(
        @Query('userId') userId: string,
        @Query('month') month?: number,
        @Query('year') year?: string
    ) {
        return firstValueFrom(
            this.socialMediaClient.send('schedule.fetchEventsByMonth', {
                userId,
                month,
                year
            })
        );
    }

    @Delete('delete/scheduledEvent')
    async deleteScheduledEvent(
        @Query('eventId') eventId: string,
        @Query('userId') userId: string
    ) {
        return firstValueFrom(
            this.socialMediaClient.send('delete.scheduledEvent', {
                eventId,
                userId
            })
        );
    }

    @Post('schedule/video-post')
    @UseInterceptors(FileInterceptor('file'))
    async scheduleVideoPost(
        @UploadedFile() file: Express.Multer.File,
        @Body()
        body: {
            userId: string;
            userEmail?: string;
            displayName?: string;
            title: string;
            privacyLevel?: string;
            scheduledTime: string;
            eventTypes: string;
            tags?: string;
            description?: string;
            postType: string;
            existingPath?: string;
            existingName?: string; // ✅ Add for frontend to pass as fallback
        }
    ) {
        if (!file && !body.existingPath) {
            throw new Error('No file uploaded');
        }

        const uploadDir = path.join(process.cwd(), 'uploads');
        await fs.mkdir(uploadDir, { recursive: true });

        // 📌 Keep track of original filename
        let originalName = file?.originalname || body.existingName;
        let filePath = body.existingPath;

        if (file) {
            const ext = path.extname(file.originalname);
            filePath = path.join(uploadDir, `${uuidv4()}${ext}`);
            await fs.writeFile(filePath, file.buffer);
        }

        const parsedEventTypes = Array.isArray(body.eventTypes)
            ? body.eventTypes
            : typeof body.eventTypes === 'string'
              ? body.eventTypes
                    .split(',')
                    .map((e) => e.trim())
                    .filter(Boolean)
              : [];

        if (parsedEventTypes.length === 0) {
            throw new Error('No event types provided for scheduling.');
        }

        // ✅ Forward original filename to microservice
        const payload = {
            userId: body.userId,
            title: body.title,
            file: filePath,
            originalName, // ✅ NEW
            tags: body.tags?.trim()
                ? body.tags.split(' ').map((tag) => tag.trim())
                : [],
            description: body.description?.trim() || undefined
        };

        const result = await firstValueFrom(
            this.socialMediaClient.send('schedule.videoPost', {
                userId: body.userId,
                payload,
                scheduledTime: body.scheduledTime,
                eventTypes: parsedEventTypes,
                userEmail: body.userEmail,
                displayName: body.displayName,
                postType: body.postType
            })
        );

        return result;
    }

    @Post('duplicate/scheduledEvent')
    async duplicateEvent(
        @Query('eventId') eventId: string,
        @Query('userId') userId: string
    ) {
        return firstValueFrom(
            this.socialMediaClient.send('duplicate.scheduleEvent', {
                eventId,
                userId
            })
        );
    }

    @Post('schedule/video-update')
    @UseInterceptors(FileInterceptor('file'))
    async scheduleVideoUpdate(
        @UploadedFile() file: Express.Multer.File,
        @Body()
        body: {
            eventId: string;
            userId: string;
            userEmail?: string;
            displayName?: string;
            title?: string;
            privacyLevel?: string;
            scheduledTime?: string;
            eventTypes?: string;
            tags?: string;
            description?: string;
            postType?: string;
            filePath?: string; // 👈 comes from old data
        }
    ) {
        if (!body.eventId) {
            throw new Error('Missing event ID for update');
        }

        // 🧩 Parse event types
        const parsedEventTypes = Array.isArray(body.eventTypes)
            ? body.eventTypes
            : typeof body.eventTypes === 'string'
              ? body.eventTypes
                    .split(',')
                    .map((e) => e.trim())
                    .filter(Boolean)
              : [];

        if (parsedEventTypes.length === 0) {
            throw new Error('No event types provided for scheduling.');
        }

        // 🧠 Prepare payload
        const payload: Record<string, any> = {
            userId: body.userId,
            title: body.title,
            tags: body.tags?.trim()
                ? body.tags.split(' ').map((tag) => tag.trim())
                : [],
            description: body.description?.trim() || undefined,
            file: body.filePath // 👈 default to old file path
        };

        // 💾 If new file is uploaded, overwrite filePath
        if (file) {
            const uploadDir = path.join(process.cwd(), 'uploads');
            await fs.mkdir(uploadDir, { recursive: true });

            const ext = path.extname(file.originalname);
            const newFilePath = path.join(uploadDir, `${uuidv4()}${ext}`);

            await fs.writeFile(newFilePath, file.buffer);
            payload.file = newFilePath; // ✅ replace with new file
        }

        // 🚀 Send update request to microservice
        const result = await firstValueFrom(
            this.socialMediaClient.send('update.scheduled_event', {
                id: body.eventId,
                updateDto: {
                    payload,
                    scheduledTime: body.scheduledTime
                        ? new Date(body.scheduledTime).getTime()
                        : undefined,
                    eventType: parsedEventTypes[0],
                    postType: body.postType,
                    userEmail: body.userEmail,
                    displayName: body.displayName
                }
            })
        );

        console.log('✅ Update response:', result);
        return result;
    }

    @Post('schedule/email-send')
    @UseInterceptors(FilesInterceptor('files', 5)) // allow up to 5 files
    async scheduleEmailSend(
        @UploadedFiles() files: Express.Multer.File[],
        @Body() body: any
    ) {
        const {
            userId,
            userEmail,
            scheduledTime,
            to,
            subject,
            text,
            eventType
        } = body;

        // Define payload
        const payload = {
            to,
            subject,
            text,
            attachments: files
        };

        console.log('Scheduling email send with data:', body);
        // Send the scheduling request to the queue
        return firstValueFrom(
            this.socialMediaClient.send('schedule.emailSend', {
                userId,
                payload,
                scheduledTime: scheduledTime,
                eventType,
                userEmail
            })
        );
    }

    // slack
    @Get('slack/listChannels')
    async getChannels(@Query('teamName') teamName: string) {
        return await firstValueFrom(
            this.socialMediaClient.send('slack.listChannels', { teamName })
        );
    }

    @Get('slack/analytics/channel-engagement')
    async channelEngagement(
        @Query('teamName') teamName: string,
        @Query('channelId') channelId: string
    ) {
        return firstValueFrom(
            this.socialMediaClient.send('slack.analytics.channelEngagement', {
                teamName,
                channelId
            })
        );
    }

    @Get('slack/add-app-channel')
    async addAppToChannel(
        @Query('teamName') teamName: string,
        @Query('channelId') channelId: string
    ) {
        return firstValueFrom(
            this.socialMediaClient.send('slack.addAppToChannel', {
                teamName,
                channelId
            })
        );
    }

    @Get('slack/analytics/top-engaged-users')
    async topEngagedUser(
        @Query('userId') userId: string,
        @Query('channelId') channelId: string
    ) {
        return firstValueFrom(
            this.socialMediaClient.send('slack.analytics.topEngagedUsers', {
                userId,
                channelId
            })
        );
    }

    @Get('slack/analytics/best-posting-times')
    async bestPostingTimes(
        @Query('userId') userId: string,
        @Query('channelId') channelId: string
    ) {
        return firstValueFrom(
            this.socialMediaClient.send('slack.analytics.bestPostingTimes', {
                userId,
                channelId
            })
        );
    }

    /** GET /slack/messages?teamName=acme&channelId=C123 */
    @Get('slack/messages')
    async getMessages(
        @Query('teamName') teamName: string,
        @Query('channelId') channelId: string
    ) {
        return firstValueFrom(
            this.socialMediaClient.send('slack.readMessages', {
                teamName,
                channelId
            })
        );
    }

    /** POST /slack/send */
    @Post('slack/send')
    async sendMessage(
        @Body() body: { teamName: string; channelId: string; text: string }
    ) {
        return firstValueFrom(
            this.socialMediaClient.send('slack.sendMessage', body)
        );
    }

    /** POST /slack/reply */
    @Post('slack/reply')
    async replyMessage(
        @Body() body: { teamName: string; channelId: string; text: string }
    ) {
        return firstValueFrom(
            this.socialMediaClient.send('slack.replyToMessage', body)
        );
    }

    // youtube
    @Get('youtube/analytics')
    async getYoutubeAnalytics(
        @Query('userId') userId: string,
        @Query('userEmail') userEmail: string,
        @Query('startDate') startDate: string,
        @Query('endDate') endDate: string,
        @Query('metrics') metrics: string,
        @Query('dimensions') dimensions?: string,
        @Query('filters') filters?: string
    ) {
        return await firstValueFrom(
            this.socialMediaClient.send('youtube.analytics.channel', {
                userId,
                startDate,
                endDate,
                metrics,
                dimensions,
                filters,
                userEmail
            })
        );
    }

    // YouTube Integration Routes
    @Get('youtube/channel-details')
    async getChannelDetails(@Query('email') email: string) {
        return firstValueFrom(
            this.socialMediaClient.send('youtube.getChannelDetails', { email })
        );
    }

    @Get('youtube/videos')
    async getMyVideos(
        @Query('userEmail') userEmail: string,
        @Query('pageToken') pageToken?: string
    ) {
        console.log(userEmail, pageToken, 'ttttttttttttttttttttttt');
        return firstValueFrom(
            this.socialMediaClient.send('youtube.getMyVideos', {
                userEmail,
                pageToken
            })
        );
    }

    @Get('tiktok/user-videos')
    async getTikTokUserVideos(
        @Query('userId') userId: string,
        @Query('cursor') cursor?: number
    ) {
        return firstValueFrom(
            this.socialMediaClient.send('tiktok.getUserVideos', {
                userId,
                cursor
            })
        );
    }

    @Post('tiktok/post-video')
    @UseInterceptors(FileInterceptor('file')) // Accepts file upload
    async postTikTokVideo(
        @UploadedFile() file: Express.Multer.File,
        @Body() body: { userId: string; title: string; privacyLevel?: string }
    ) {
        if (!file) {
            throw new Error('No file uploaded');
        }

        // Construct the payload for microservice
        const payload = {
            userId: body.userId,
            title: body.title,
            privacyLevel: body.privacyLevel ?? 'SELF_ONLY',
            file
        };

        return firstValueFrom(
            this.socialMediaClient.send('tiktok.uploadVideo', payload)
        );
    }

    @Get('youtube/read/comments')
    async readComments(
        @Query('videoId') videoId: string,
        @Query('userId') userId: string,
        @Query('nextPageToken') nextPageToken?: string
    ) {
        console.log('reading comments...............');
        return firstValueFrom(
            this.socialMediaClient.send('youtube.readComments.onVideo', {
                videoId,
                userId,
                nextPageToken
            })
        );
    }

    @Post('youtube/add/comments')
    async addComment(
        @Body() body: { commentText: string; videoId: string; userId: string }
    ) {
        const { commentText, videoId, userId } = body;
        return firstValueFrom(
            this.socialMediaClient.send('youtube.addComment', {
                videoId,
                commentText,
                userId
            })
        );
    }

    @Delete('youtube/delete/comment')
    async deleteComment(@Body() body: { commentId: string; userId: string }) {
        const { commentId, userId } = body;

        return firstValueFrom(
            this.socialMediaClient.send('youtube.deleteComment', {
                commentId: body.commentId,
                userId: body.userId
            })
        );
    }

    @Get('fetch/comments')
    async fetchNewComments(
        @Query()
        data: {
            userEmail: string;
            userId: string;
            page?: number;
            limit?: number;
        }
    ) {
        const payload = {
            userEmail: data.userEmail,
            userId: data.userId,
            page: data.page ? Number(data.page) : 1,
            limit: data.limit ? Number(data.limit) : 20
        };

        return this.socialMediaClient.send(
            'youtube.fetch.new.comments.withMentions',
            payload
        );
    }

    @Get('telegram/messages')
    @UseGuards(JwtAuthGuard)
    async getTelegramMessages(
        @Body() data: { phone: string },
        @UserId() userId: string
    ) {
        return firstValueFrom(
            this.socialMediaClient.send('telegram.getMessages', {
                ...data,
                userId
            })
        );
    }

    @Get('telegram/chats')
    @UseGuards(JwtAuthGuard)
    async getTelegramChats(
        @Body() data: { phone: string },
        @UserId() userId: string
    ) {
        return firstValueFrom(
            this.socialMediaClient.send('telegram.getChats', {
                ...data,
                userId
            })
        );
    }

    @Get('telegram/chats-with')
    @UseGuards(JwtAuthGuard)
    async getTelegramChatsWith(
        @Body() data: { phone: string; chatid: string; accessHash: string },
        @UserId() userId: string
    ) {
        return firstValueFrom(
            this.socialMediaClient.send('telegram.getChatsWith', {
                ...data,
                userId
            })
        );
    }

    @Post('telegram/reply')
    async replyToTelegramMessage(
        @Body()
        data: {
            phoneNumber: string;
            chatId: string;
            messageId: string;
            text: string;
        },
        @UserId() userId: string
    ) {
        return firstValueFrom(
            this.socialMediaClient.send('telegram.replyMessage', {
                ...data,
                userId
            })
        );
    }

    @Post('telegram/send-message')
    @UseGuards(JwtAuthGuard)
    async sendTelegramMessage(
        @Body()
        data: {
            phone: string;
            message: string;
            userId: string;
            accessHash: string;
        },
        @UserId() userId: string
    ) {
        return firstValueFrom(
            this.socialMediaClient.send('telegram.sendMessage', {
                ...data,
                userId
            })
        );
    }

    @Get('file/metadata')
    async getFileMetadata(@Query('filePath') filePath: string) {
        console.log('Received filePath:', filePath); // Debug log

        if (!filePath) {
            throw new BadRequestException(
                'filePath query parameter is required'
            );
        }

        // Validate file exists
        if (!fz.existsSync(filePath)) {
            throw new Error(`File not found at path: ${filePath}`);
        }

        const stats = fz.statSync(filePath);
        const fileSize = stats.size;

        const extension = filePath.split('.').pop()?.toLowerCase();
        const videoExtensions = ['mp4', 'mov', 'mkv', 'avi', 'webm'];
        const isVideo = videoExtensions.includes(extension || '');

        if (!isVideo) {
            return { isVideo, fileSize, duration: null };
        }

        try {
            const duration = await new Promise<number>((resolve, reject) => {
                const process = spawn('ffprobe', [
                    // Use string instead of variable
                    '-v',
                    'error',
                    '-show_entries',
                    'format=duration',
                    '-of',
                    'default=noprint_wrappers=1:nokey=1',
                    filePath
                ]);

                let output = '';
                process.stdout.on('data', (d) => (output += d.toString()));
                process.stderr.on('data', (err) =>
                    console.error(err.toString())
                );

                process.on('close', (code) => {
                    if (code === 0) {
                        resolve(parseFloat(output) || 0);
                    } else {
                        reject(
                            new Error(
                                `FFprobe process exited with code ${code}`
                            )
                        );
                    }
                });
                process.on('error', reject);
            });

            return { isVideo, fileSize, duration };
        } catch (error) {
            console.error('Error getting video duration:', error);
            return {
                isVideo,
                fileSize,
                duration: null,
                error: 'Failed to get duration'
            };
        }
    }

    @Get('outlook/emails')
    async getOutlookEmails(@Query('email') email: string) {
        console.log({ email });
        return firstValueFrom(
            this.socialMediaClient.send('outlook.emails', { email })
        );
    }

    @Get('outlook/email/:id')
    async readOutlookEmail(@Param('id') id: string) {
        return firstValueFrom(
            this.socialMediaClient.send('outlook.emailId', { id })
        );
    }

    @Post('outlook/email/:id/reply')
    async replyToOutlookEmail(
        @Param('id') id: string,
        @Body() data: { message: string }
    ) {
        return firstValueFrom(
            this.socialMediaClient.send('outlook.emailReply', {
                id,
                message: data.message
            })
        );
    }

    @Post('outlook/send-email')
    async sendOutlookEmail(@Body() dto: any) {
        return firstValueFrom(
            this.socialMediaClient.send('outlook.sendEmail', dto)
        );
    }
}
