import {
    Injectable,
    Logger,
    BadRequestException,
    NotFoundException,
    InternalServerErrorException
} from '@nestjs/common';
import { GoogleAuthService } from '../../google-auth.service';

@Injectable()
export class YoutubeStatsService {
    private readonly logger = new Logger(YoutubeStatsService.name);
    constructor(private readonly authService: GoogleAuthService) {}

    async getMyChannelDetails(userEmail: string) {
        if (!userEmail) {
            throw new BadRequestException('userEmail is missing');
        }
        try {
            const youtubeClient =
                await this.authService.getYoutubeClientByUserEmail(userEmail);
            const response = await youtubeClient.channels.list({
                part: ['snippet', 'contentDetails', 'statistics'],
                mine: true,
                maxResults: 2
            });
            return response.data.items || 'user has no channel';
        } catch (error) {
            this.logger.error('Error fetching channel details', error);
            throw new InternalServerErrorException(
                'Failed to fetch channel details'
            );
        }
    }

    async getUploadsPlaylistIds(userEmail: string): Promise<string[]> {
        const myChannels = await this.getMyChannelDetails(userEmail);
        if (myChannels === 'user has no channel') {
            throw new NotFoundException('User has no channel');
        }
        const uploadsPlaylistIds = myChannels
            .map((channel) => channel.contentDetails?.relatedPlaylists?.uploads)
            .filter(Boolean);
        if (!uploadsPlaylistIds.length) {
            throw new NotFoundException('No uploads playlist found');
        }
        return uploadsPlaylistIds as string[];
    }

    async fetchPlaylistVideos(
        userEmail: string,
        playlistId: string,
        pageToken?: string,
        pageSize = 10
    ) {
        const youtubeClient =
            await this.authService.getYoutubeClientByUserEmail(userEmail);
        const response = await youtubeClient.playlistItems.list({
            playlistId,
            part: ['snippet', 'contentDetails'],
            maxResults: pageSize,
            pageToken
        });
        return {
            items: response.data.items ?? [],
            nextPageToken: response.data.nextPageToken || null
        };
    }

    async getMyVideosWithStats(
        userEmail: string,
        pageToken?: string,
        pageSize = 10
    ) {
        if (!userEmail) throw new BadRequestException('userEmail is missing');
        try {
            this.logger.log(
                `Fetching videos (with stats) for user: ${userEmail}`
            );
            const uploadsPlaylistIds =
                await this.getUploadsPlaylistIds(userEmail);
            const playlistId = uploadsPlaylistIds[0];
            const { items, nextPageToken } = await this.fetchPlaylistVideos(
                userEmail,
                playlistId,
                pageToken,
                pageSize
            );
            const videoIds = items
                .map((item) => item.contentDetails?.videoId)
                .filter(Boolean) as string[];
            const videosWithStats = videoIds.length
                ? await this.getVideoStatistics(videoIds, userEmail)
                : [];
            return {
                items: videosWithStats,
                nextPageToken
            };
        } catch (error) {
            this.logger.error(
                `Error fetching videos for userEmail=${userEmail}`,
                error
            );
            throw new InternalServerErrorException('Failed to fetch videos');
        }
    }

    async getVideoStatistics(videoIds: string[], userEmail: string) {
        const youtubeClient =
            await this.authService.getYoutubeClientByUserEmail(userEmail);
        const statsResponse = await youtubeClient.videos.list({
            id: videoIds,
            part: ['snippet', 'statistics', 'status']
        });
        const videosWithStats = statsResponse.data.items?.map((video) => ({
            id: video.id,
            title: video.snippet?.title,
            description: video.snippet?.description,
            publishedAt: video.snippet?.publishedAt,
            status: video.status?.privacyStatus,
            stats: video.statistics
        }));
        return videosWithStats || [];
    }

    async getAllUploadedVideoIds(userEmail: string): Promise<string[]> {
        if (!userEmail) throw new BadRequestException('userEmail is missing');

        try {
            // Step 1: Get uploads playlist IDs
            const uploadsPlaylistIds =
                await this.getUploadsPlaylistIds(userEmail);
            if (!uploadsPlaylistIds.length) return [];

            const allVideoIds: string[] = [];

            // Step 2: Loop through each playlist (usually 1)
            for (const playlistId of uploadsPlaylistIds) {
                let nextPageToken: string | undefined = undefined;

                do {
                    // Fetch playlist videos
                    const { items, nextPageToken: newPageToken } =
                        await this.fetchPlaylistVideos(
                            userEmail,
                            playlistId,
                            nextPageToken,
                            50 // max allowed per request
                        );

                    // Extract video IDs
                    const videoIds = items
                        .map((item) => item.contentDetails?.videoId)
                        .filter((id): id is string => !!id);

                    allVideoIds.push(...videoIds);

                    nextPageToken = newPageToken || undefined;
                } while (nextPageToken);
            }

            return allVideoIds;
        } catch (error) {
            this.logger.error(
                `Error fetching all uploaded video IDs for ${userEmail}`,
                error
            );
            throw new InternalServerErrorException('Failed to fetch video IDs');
        }
    }
}
