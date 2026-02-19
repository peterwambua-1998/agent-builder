import {
    Injectable,
    Logger,
    InternalServerErrorException
} from '@nestjs/common';
import { GoogleAuthService } from '../../google-auth.service';
import { YoutubeStatsService } from './youtube-stats.service';
import { createReadStream } from 'fs';
import { UploadVideoDto } from '../dto/upload-video.dto';

@Injectable()
export class YoutubeVideoService {
    private readonly logger = new Logger(YoutubeVideoService.name);
    constructor(private readonly authService: GoogleAuthService) {}

    async uploadVideo(dto: UploadVideoDto) {
        try {
            const youtube = await this.authService.getYoutubeClientByUserEmail(
                dto.userEmail
            );
            const res = await youtube.videos.insert({
                part: ['snippet', 'status'],
                requestBody: {
                    snippet: {
                        title: dto.title,
                        description: dto.description,
                        tags: dto.tags
                    },
                    status: {
                        privacyStatus: dto.privacyStatus || 'private'
                    }
                },
                media: {
                    body: createReadStream(dto.filePath)
                }
            });
            this.logger.log(`Video uploaded successfully: ${res.data.id}`);
            return res.data;
        } catch (error) {
            this.logger.error(
                `Error uploading video for userId=${dto.userId} userEmail=${dto.userEmail}: ${error?.message || error}`,
                error
            );
            throw new InternalServerErrorException(
                `Failed to upload video: ${error.message}`
            );
        }
    }
}
