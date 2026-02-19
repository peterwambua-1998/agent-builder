import { ClientProxy } from '@nestjs/microservices';
import {
    Inject,
    Injectable,
    Logger,
    UnauthorizedException
} from '@nestjs/common';
import axios from 'axios';

import * as fs from 'fs';
import * as path from 'path';
import mime from 'mime-types';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class TikTokVideoService {
    private readonly logger = new Logger(TikTokVideoService.name);

    constructor(
        @Inject('INTEGRATIONS_SERVICE')
        private readonly integrationsService: ClientProxy
    ) {}

    private async getTiktokUserByDisplayName(displayName: string) {
        return await firstValueFrom(
            this.integrationsService.send('tiktok.getTitikUserbyDisplayName', {
                displayName
            })
        );
    }

    async getUserVideos(
        displayName: string,
        cursor: number = 0,
        maxCount: number = 10
    ): Promise<any> {
        const user = await this.getTiktokUserByDisplayName(displayName);
        if (!user || !user.accessToken) {
            this.logger.warn(
                `No user or access token found for displayName: ${displayName}`
            );
            throw new UnauthorizedException('No user or access token found');
        }

        try {
            const fields = [
                'id',
                'title',
                'cover_image_url',
                'embed_link',
                'embed_html',
                'create_time',
                'like_count',
                'comment_count',
                'share_count',
                'view_count',
                'video_description'
            ].join(',');

            const response = await axios.post(
                `https://open.tiktokapis.com/v2/video/list/?fields=${fields}`,
                {
                    ...(cursor ? { cursor } : {}),
                    max_count: maxCount
                },
                {
                    headers: {
                        Authorization: `Bearer ${user.accessToken}`,
                        'Content-Type': 'application/json'
                    }
                }
            );

            const { data, error } = response.data;

            if (error?.code && error.code !== 'ok') {
                this.logger.error(`TikTok API error: ${error.message}`);
                throw new Error(`TikTok API error: ${error.message}`);
            }

            return {
                videos: data?.videos || [],
                hasMore: data?.has_more || false,
                nextCursor: data?.cursor || null
            };
        } catch (error) {
            this.logger.error(
                `Error fetching videos for displayName: ${displayName}`,
                error.stack
            );
            throw error;
        }
    }

    async postVideo(
        displayName: string,
        title: string,
        filePath: string,
        privacyLevel: string = 'SELF_ONLY'
    ): Promise<any> {
        const user = await this.getTiktokUserByDisplayName(displayName);
        if (!user?.accessToken) {
            throw new UnauthorizedException('No valid access token');
        }

        const { data } = await this.initPost(
            user.accessToken,
            title,
            filePath,
            privacyLevel
        );

        const publishId = data.publish_id;
        const uploadUrl = data.upload_url;
        this.logger.log(`Initialized post with publishId: ${publishId}`);

        // Step 2: Upload the video file in chunks
        await this.uploadVideoFile(uploadUrl, filePath);
        this.logger.log(`Uploaded video for publishId: ${publishId}`);

        const status = await this.checkPostStatus(publishId, user.accessToken);
        this.logger.log(
            `Post status for publishId ${publishId}: ${JSON.stringify(status)}`
        );

        return { publishId, status };
    }

    async initPost(
        accessToken: string,
        title: string,
        filePath: string,
        privacyLevel: string = 'SELF_ONLY'
    ) {
        try {
            const stat = fs.statSync(filePath);
            const fileSize = stat.size;
            let chunkSize = 10_485_760; // default 10MB
            let totalChunks = Math.ceil(fileSize / chunkSize);

            // If video fits inside one chunk => chunk size must = file size!
            if (totalChunks === 1) {
                chunkSize = fileSize;
            }

            const payload = {
                post_info: {
                    title: title,
                    privacy_level: privacyLevel.toUpperCase(),
                    disable_duet: false,
                    disable_comment: false,
                    disable_stitch: false
                },
                source_info: {
                    source: 'FILE_UPLOAD',
                    video_size: fileSize,
                    chunk_size: chunkSize,
                    total_chunk_count: totalChunks
                }
            };

            console.log(payload);

            const response = await axios.post(
                'https://open.tiktokapis.com/v2/post/publish/video/init/',
                payload,
                {
                    headers: {
                        Authorization: `Bearer ${accessToken}`,
                        'Content-Type': 'application/json; charset=UTF-8'
                    }
                }
            );

            console.log('TikTok Init Success:', response.data);
            return response.data;
        } catch (error: any) {
            this.logger.error(
                'TikTok Init Error:',
                error?.response?.data || error.message
            );
            throw new Error(
                `TikTok init failed: ${
                    error?.response?.data?.error?.message || error.message
                }`
            );
        }
    }

    /**
     * Step 2: Upload video in chunks
     */
    async uploadVideoFile(
        uploadUrl: string,
        filePath: string,
        videoType: string = 'video/mp4'
    ): Promise<void> {
        const file = fs.readFileSync(filePath);
        const totalSize = file.length;
        const chunkSize = 10 * 1024 * 1024; // 10MB
        let start = 0;

        while (start < totalSize) {
            const end = Math.min(start + chunkSize, totalSize);
            const chunk = file.subarray(start, end);

            const contentRange = `bytes ${start}-${end - 1}/${totalSize}`;

            this.logger.log(`Uploading chunk: ${contentRange}`);

            await axios.put(uploadUrl, chunk, {
                headers: {
                    'Content-Type': videoType,
                    'Content-Length': chunk.length,
                    'Content-Range': contentRange
                }
            });

            start = end;
        }

        this.logger.log('Upload complete ✅');
    }

    /**
     * Step 3 (Optional): Query publish status
     */
    /**
     * Step 3 (Optional): Query publish status
     */
    async checkPostStatus(
        publishId: string,
        accessToken: string
    ): Promise<any> {
        try {
            const response = await axios.post(
                'https://open.tiktokapis.com/v2/post/publish/status/fetch/',
                {
                    publish_id: publishId // Send publishId in the request body
                },
                {
                    headers: {
                        Authorization: `Bearer ${accessToken}`,
                        'Content-Type': 'application/json; charset=UTF-8'
                    }
                }
            );

            return response.data;
        } catch (error) {
            this.logger.error('Error checking publish status', error.stack);
            throw error;
        }
    }
}
