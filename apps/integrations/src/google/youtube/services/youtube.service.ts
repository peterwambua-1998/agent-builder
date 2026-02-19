import {
    Injectable,
    NotFoundException,
    InternalServerErrorException,
    Logger,
    BadRequestException
} from '@nestjs/common';
import { google, youtube_v3 } from 'googleapis';
import { GoogleAuthNdAuthZ } from '../../auth/google-auth.service';
import { GoogleTokenDto } from '../../dto/google.dto';
import { GoogleServices } from '../../google.services';
import { createReadStream } from 'fs';

@Injectable()
export class YoutubeService {
    private readonly logger = new Logger(YoutubeService.name);
    private slug = 'youtube';

    constructor(
        private googleAuthService: GoogleAuthNdAuthZ,
        private googleServices: GoogleServices
    ) {}

    async getYoutubeClient(data: {
        userEmail?: string;
        userId?: string;
    }): Promise<youtube_v3.Youtube> {
        const { userId, userEmail } = data;

        if (!userId && !userEmail) {
            throw new BadRequestException('userId or userEmail is missing');
        }

        try {
            const user = userId
                ? await this.googleServices.findGoogleUserById(
                      userId,
                      this.slug
                  )
                : await this.googleServices.findGoogleUser(
                      userEmail!,
                      this.slug
                  );

            const accesstokens =
                await this.googleAuthService.validateAcesssTokenandRefresh(
                    user
                );
            const authClient =
                await this.googleAuthService.getAuthenticatedClient(
                    {
                        accessToken: accesstokens,
                        refreshToken: user.refreshToken
                    },
                    this.slug
                );
            return google.youtube({ version: 'v3', auth: authClient });
        } catch (error) {
            this.logger.error('Failed to initialize YouTube client', error);
            throw new InternalServerErrorException(
                'Failed to initialize YouTube client'
            );
        }
    }

    async deleteYoutubeUser(userEmail: string): Promise<string> {
        try {
            await this.googleAuthService.revokeUserToken(userEmail, this.slug);
            this.logger.log(`Successfully deleted YouTube user: ${userEmail}`);
            return `Successfully deleted YouTube user: ${userEmail}`;
        } catch (error) {
            this.logger.error(
                `Failed to delete YouTube user: ${userEmail}`,
                error
            );
            throw new InternalServerErrorException(
                'Failed to delete YouTube user'
            );
        }
    }

    async getMyChannelDetails({
        userId,
        userEmail
    }: {
        userId?: string;
        userEmail?: string;
    }) {
        if (!userId && !userEmail) {
            throw new BadRequestException('userId or userEmail is missing');
        }

        try {
            const youtubeClient = userId
                ? await this.getYoutubeClient({ userId })
                : await this.getYoutubeClient({ userEmail });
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
        const myChannels = await this.getMyChannelDetails({ userEmail });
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
        youtubeClient: youtube_v3.Youtube,
        playlistId: string,
        pageToken?: string,
        pageSize = 10
    ): Promise<{
        items: youtube_v3.Schema$PlaylistItem[];
        nextPageToken: string | null;
    }> {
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
            const youtubeClient = await this.getYoutubeClient({ userEmail });
            const uploadsPlaylistIds =
                await this.getUploadsPlaylistIds(userEmail);

            // For simplicity, use the first uploads playlist
            const playlistId = uploadsPlaylistIds[0];
            const { items, nextPageToken } = await this.fetchPlaylistVideos(
                youtubeClient,
                playlistId,
                pageToken,
                pageSize
            );

            const videoIds = items
                .map((item) => item.contentDetails?.videoId)
                .filter(Boolean) as string[];

            const videosWithStats = videoIds.length
                ? await this.getVideoStatistics(videoIds, youtubeClient)
                : [];

            return {
                items: videosWithStats,
                nextPageToken
            };
        } catch (error) {
            if (error instanceof NotFoundException) throw error;
            this.logger.error('Error fetching videos with stats', error);
            throw new InternalServerErrorException(
                'Failed to fetch videos with stats'
            );
        }
    }

    async getMyVideos(userEmail: string) {
        if (!userEmail) {
            throw new BadRequestException('userEmail is missing');
        }

        try {
            this.logger.log(`Fetching videos for user: ${userEmail}`);
            const youtubeClient = await this.getYoutubeClient({ userEmail });
            const myChannels = await this.getMyChannelDetails({ userEmail });

            if (myChannels === 'user has no channel') {
                throw new NotFoundException('User has no channel');
            }

            const uploadsPlaylistIds = myChannels
                .map(
                    (channel) =>
                        channel.contentDetails?.relatedPlaylists?.uploads
                )
                .filter(Boolean);

            if (!uploadsPlaylistIds.length) {
                throw new NotFoundException('No uploads playlist found');
            }

            const allVideos: youtube_v3.Schema$PlaylistItem[] = [];

            for (const playlistId of uploadsPlaylistIds) {
                const response = await youtubeClient.playlistItems.list({
                    playlistId,
                    part: ['snippet', 'contentDetails'],
                    maxResults: 10
                });

                if (response.data.items?.length) {
                    allVideos.push(...response.data.items);
                }
            }

            return allVideos.length ? allVideos : 'No videos found';
        } catch (error) {
            if (error instanceof NotFoundException) {
                throw error;
            }
            this.logger.error('Error fetching videos', error);
            throw new InternalServerErrorException('Failed to fetch videos');
        }
    }

    async readAllCommentOnVideo(
        videoId: string,
        userEmail: string,
        nextPageToken?: string
    ) {
        this.logger.log(`Reading comments for video: ${videoId}`);

        try {
            const youtubeClient = await this.getYoutubeClient({ userEmail });

            let pageToken: string | undefined = undefined;

            const response = await youtubeClient.commentThreads.list({
                videoId,
                part: ['snippet', 'replies'],
                textFormat: 'plainText',
                maxResults: 20,
                pageToken
            });

            const allComments = response.data.items;

            return {
                comments: allComments,
                nextPageToken: response.data.nextPageToken
            };
        } catch (error) {
            this.logger.error(
                `Error reading comments on video ${videoId}`,
                error
            );
            throw new InternalServerErrorException(
                'Failed to read video comments'
            );
        }
    }

    async addACommenttoVideo(
        videoId: string,
        commentText: string,
        userEmail: string
    ) {
        if (!videoId.trim()) {
            throw new BadRequestException('Video ID cannot be empty');
        }

        if (!commentText.trim()) {
            throw new BadRequestException('Comment text cannot be empty');
        }

        try {
            const youtubeClient = await this.getYoutubeClient({ userEmail });

            const response = await youtubeClient.commentThreads.insert({
                part: ['snippet'],
                requestBody: {
                    snippet: {
                        videoId,
                        topLevelComment: {
                            snippet: {
                                textOriginal: commentText
                            }
                        }
                    }
                }
            });

            return response.data;
        } catch (error) {
            this.logger.error(
                `Error adding comment to video ${videoId}`,
                error
            );
            throw new InternalServerErrorException(
                'Failed to add comment to video'
            );
        }
    }

    async deleteAcommentonVideo(commentId: string, userEmail: string) {
        if (!userEmail) {
            throw new BadRequestException('userEmail is missing');
        }

        if (!commentId.trim()) {
            throw new BadRequestException('Comment ID cannot be empty');
        }

        try {
            const youtubeClient = await this.getYoutubeClient({ userEmail });
            await youtubeClient.comments.delete({ id: commentId });

            return 'Comment deleted successfully';
        } catch (error) {
            if (error.response?.status === 403) {
                throw new NotFoundException(
                    'You do not have permission to delete this comment, or the comment does not exist.'
                );
            }
            this.logger.error(`Error deleting comment ${commentId}`, error);
            throw new InternalServerErrorException('Failed to delete comment');
        }
    }

    async uploadVideo(
        userEmail: string,
        filePath: string,
        title: string,
        description?: string,
        privacyStatus: 'public' | 'private' | 'unlisted' = 'private',
        tags?: string[]
    ): Promise<youtube_v3.Schema$Video> {
        try {
            const youtube = await this.getYoutubeClient({ userEmail });

            const res = await youtube.videos.insert({
                part: ['snippet', 'status'],
                requestBody: {
                    snippet: {
                        title,
                        description,
                        tags
                    },
                    status: {
                        privacyStatus
                    }
                },
                media: {
                    body: createReadStream(filePath)
                }
            });

            this.logger.log(`Video uploaded successfully: ${res.data.id}`);

            return res.data;
        } catch (error) {
            this.logger.error(`Error uploading video ${userEmail}`, error);
            throw new InternalServerErrorException('Failed to upload video');
        }
    }

    async getVideoStatistics(
        videoIds: string[],
        youtubeClient: youtube_v3.Youtube
    ) {
        const statsResponse = await youtubeClient.videos.list({
            id: videoIds,
            part: ['snippet', 'statistics', 'status']
        });

        // 4️⃣ Merge stats with original playlist data
        const videosWithStats = statsResponse.data.items?.map((video) => ({
            id: video.id,
            title: video.snippet?.title,
            description: video.snippet?.description,
            publishedAt: video.snippet?.publishedAt,
            status: video.status?.privacyStatus,
            stats: video.statistics // contains viewCount, likeCount, commentCount, etc.
        }));
        return videosWithStats || [];
    }
}
