import { TikTokUserService } from './tiktok-user.service';
import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import axios from 'axios';
import * as fs from 'fs';
import mime from 'mime-types';
import { TikTokAuthService } from './tiktok-auth.service';

@Injectable()
export class TikTokVideoService {
    private readonly logger = new Logger(TikTokVideoService.name);

    constructor(
        private readonly tikTokUserService: TikTokUserService,
        private readonly tikTokAuthService: TikTokAuthService
    ) {}

    async getUserVideos(
        displayName: string,
        cursor: number = 0,
        maxCount: number = 10
    ): Promise<any> {
        const user =
            await this.tikTokUserService.getUserDisplayName(displayName);
        if (!user || !user.accessToken) {
            this.logger.warn(
                `No user or access token found for displayName: ${displayName}`
            );
            throw new UnauthorizedException('No user or access token found');
        }
        const accessToken =
            await this.tikTokAuthService.getValidAccessToken(user);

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
                        Authorization: `Bearer ${accessToken}`,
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
        const user =
            await this.tikTokUserService.getUserDisplayName(displayName);
        if (!user?.accessToken) {
            throw new UnauthorizedException('No valid access token');
        }

        const accessToken =
            await this.tikTokAuthService.getValidAccessToken(user);

        const { publishId, uploadUrl } = await this.initPost(
            accessToken,
            title,
            filePath,
            privacyLevel
        );
        this.logger.log(`Initialized post with publishId: ${publishId}`);

        // Step 2: Upload the video file in chunks
        await this.uploadVideoFile(uploadUrl, filePath);
        this.logger.log(`Uploaded video for publishId: ${publishId}`);

        const status = await this.checkPostStatus(publishId, accessToken);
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
    ): Promise<{ publishId: string; uploadUrl: string }> {
        let chunkSize = 10 * 1024 * 1024; // 10MB

        const stats = fs.statSync(filePath);
        const videoSize = stats.size;
        if (videoSize <= 10 * 1024 * 1024) {
            chunkSize = videoSize;
        }
        const totalChunks = Math.ceil(videoSize / chunkSize);
        const privacy = 'SELF_ONLY';

        try {
            const response = await axios.post(
                'https://open.tiktokapis.com/v2/post/publish/inbox/video/init/',
                {
                    source_info: {
                        source: 'FILE_UPLOAD',
                        video_size: videoSize,
                        chunk_size: chunkSize,
                        total_chunk_count: totalChunks
                    }
                },
                {
                    headers: {
                        Authorization: `Bearer ${accessToken}`,
                        'Content-Type': 'application/json; charset=UTF-8'
                    }
                }
            );

            if (response.data.error.code !== 'ok') {
                this.logger.error(
                    `Video Init failed: ${response.data.error.message} with code ${response.data.error.code}`
                );
                throw new Error(
                    `Video Init failed: ${response.data.error.message} with code ${response.data.error.code}`
                );
            }

            const { publish_id, upload_url } = response.data.data;
            return { publishId: publish_id, uploadUrl: upload_url };
        } catch (error) {
            this.logger.error('Error initializing TikTok post', error.stack);
            throw error;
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
