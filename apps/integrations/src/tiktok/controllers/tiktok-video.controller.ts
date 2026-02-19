import { TikTokVideoService } from '../services';
import { Controller, Logger } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import * as fs from 'fs/promises';
import * as path from 'path';
import { v4 as uuidv4 } from 'uuid';

@Controller()
export class TikTokVideoController {
    private readonly logger = new Logger(TikTokVideoController.name);
    constructor(private readonly tiktokVideoService: TikTokVideoService) {}

    @MessagePattern('tiktok.getUserVideos')
    async getUserVideos(
        @Payload()
        data: {
            displayName: string;
            cursor?: number;
            maxCount?: number;
        }
    ) {
        this.logger.debug(`Fetching videos for user ${data.displayName}`);
        return this.tiktokVideoService.getUserVideos(
            data.displayName,
            data.cursor,
            data.maxCount
        );
    }

    @MessagePattern('tiktok.uploadVideo')
    async postVideo(
        @Payload()
        data: {
            displayName: string;
            title: string;
            file: Express.Multer.File;
            privacyLevel?: string;
        }
    ) {
        console.log('Uploading video:', data);
        try {
            const {
                displayName,
                title,
                file,
                privacyLevel = 'SELF_ONLY'
            } = data;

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

            // Call service to upload to TikTok
            const result = await this.tiktokVideoService.postVideo(
                displayName,
                title,
                tempPath,
                privacyLevel
            );

            // Clean up temp file
            try {
                await fs.unlink(tempPath);
            } catch (unlinkError) {
                this.logger.warn(
                    `Failed to delete temp file ${tempPath}:`,
                    unlinkError
                );
            }
            return result;
        } catch (error) {
            console.error('Error in postVideo:', error);
            throw error; // Re-throw to let message broker know
        }
    }
}
