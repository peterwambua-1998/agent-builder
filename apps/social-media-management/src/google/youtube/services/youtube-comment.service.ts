import {
    Injectable,
    Logger,
    BadRequestException,
    InternalServerErrorException,
    NotFoundException
} from '@nestjs/common';
import { GoogleAuthService } from '../../google-auth.service';
import { Comment } from '../models/comment.models';
import { InjectModel } from '@nestjs/sequelize';
import { YouTubeMentionsService } from './youtube-mentions.service';
import { LRUCache } from 'lru-cache';

@Injectable()
export class YoutubeCommentService {
    private readonly logger = new Logger(YoutubeCommentService.name);

    private readonly lastFetchCache = new LRUCache<string, string>({
        max: 5000, // store up to 5k cache keys
        ttl: 1000 * 60 * 60 * 24 // 24 hours TTL
    });

    constructor(
        private readonly authService: GoogleAuthService,
        private readonly mentionService: YouTubeMentionsService,
        @InjectModel(Comment)
        private readonly commentModel: typeof Comment
    ) {}

    private async getLastFetch(
        userEmail: string,
        videoId: string
    ): Promise<string | null> {
        return (
            this.lastFetchCache.get(`yt:lastFetch:${userEmail}:${videoId}`) ||
            null
        );
    }

    private async setLastFetch(
        userEmail: string,
        videoId: string,
        timestamp: string
    ) {
        this.lastFetchCache.set(
            `yt:lastFetch:${userEmail}:${videoId}`,
            timestamp
        );
    }

    async fetchNewCommentsForUserandMention(
        userEmail: string,
        userId: string,
        page: number = 1,
        limit: number = 20
    ) {
        this.logger.log(`Fetching new comments for user: ${userEmail}`);

        try {
            const youtube =
                await this.authService.getYoutubeClientByUserEmail(userEmail);
            const channelHandle = await this.getChannelHandle(youtube);
            const mentionPattern = new RegExp(
                `@${channelHandle}(\\b|\\W)`,
                'i'
            );

            const videoIds = await this.getAllUserVideoIds(youtube);
            this.logger.log(`Found ${videoIds.length} videos for ${userEmail}`);

            for (const videoId of videoIds) {
                await this.fetchCommentsForVideoWithMentions(
                    youtube,
                    videoId,
                    userEmail,
                    mentionPattern,
                    userId
                );
            }

            // ✅ Return paginated mentions
            return this.getCommentsByUser(userEmail);
        } catch (error) {
            this.logger.error(
                `Error fetching new comments for user: ${userEmail}`,
                error
            );
            throw new InternalServerErrorException(
                'Failed to fetch new comments'
            );
        }
    }

    private async getChannelHandle(youtube) {
        const channelInfo = await youtube.channels.list({
            part: ['snippet'],
            mine: true
        });

        const channelHandleRaw =
            channelInfo.data.items?.[0]?.snippet?.customUrl || '';

        if (!channelHandleRaw) {
            throw new NotFoundException(
                'No channel handle found for authenticated user'
            );
        }

        return channelHandleRaw.replace('@', '').toLowerCase();
    }

    private async getAllUserVideoIds(youtube): Promise<string[]> {
        let videos: string[] = [];
        let pageToken: string | undefined;

        do {
            const resp = await youtube.search.list({
                part: ['id'],
                forMine: true,
                type: ['video'],
                maxResults: 50,
                pageToken
            });

            const ids = (resp.data.items || [])
                .map((item) => item.id?.videoId)
                .filter((id) => id);

            videos.push(...ids);
            pageToken = resp.data.nextPageToken;
        } while (pageToken);

        return videos;
    }

    private async fetchCommentsForVideoWithMentions(
        youtube,
        videoId: string,
        userEmail: string,
        mentionPattern: RegExp,
        userId: string
    ) {
        const lastFetch = await this.getLastFetch(userEmail, videoId);
        this.logger.log(`lastFetch for ${videoId}: ${lastFetch || 'none'}`);

        let nextPageToken: string | undefined;
        let newestTimestamp: string | null = null;
        let stopProcessing = false;

        try {
            do {
                const publishedAfter = lastFetch || undefined;

                const resp = await youtube.commentThreads.list({
                    part: ['snippet'],
                    videoId,
                    maxResults: 100,
                    order: 'time',
                    pageToken: nextPageToken,
                    textFormat: 'plainText',
                    ...(publishedAfter && { publishedAfter })
                });

                for (const c of resp.data.items || []) {
                    const topLevelComment = c.snippet?.topLevelComment;
                    if (!topLevelComment?.snippet) continue;

                    const snippet = topLevelComment.snippet;
                    const text = snippet.textOriginal ?? '';
                    const youtubeCommentId = topLevelComment.id;
                    const publishedAt = new Date(
                        snippet.publishedAt
                    ).toISOString();

                    if (!newestTimestamp) newestTimestamp = publishedAt;
                    if (lastFetch && publishedAt <= lastFetch) {
                        stopProcessing = true;
                        break;
                    }

                    if (!mentionPattern.test(text)) continue;

                    await this.saveComment({
                        youtubeCommentId,
                        videoId,
                        userEmail,
                        authorDisplayName: snippet.authorDisplayName,
                        text,
                        publishedAt
                    });

                    this.logger.log(`✅ Saved mention for video ${videoId}`);
                }

                nextPageToken = resp.data.nextPageToken;
            } while (nextPageToken && !stopProcessing);
        } catch (error) {
            const reason = error?.cause?.errors?.[0]?.reason;

            if (reason === 'commentsDisabled') {
                this.logger.warn(
                    `⚠️ Comments disabled on video ${videoId}. Skipping.`
                );
                return;
            }

            this.logger.error(`Error fetching comments for ${videoId}`, error);
            throw new InternalServerErrorException(
                'Failed to fetch comments for video'
            );
        }

        if (newestTimestamp) {
            await this.setLastFetch(userEmail, videoId, newestTimestamp);
            this.logger.log(
                `🕒 Updated lastFetch for ${videoId}: ${newestTimestamp}`
            );
        }
    }

    async saveComment(data: {
        youtubeCommentId: string;
        videoId: string;
        userEmail: string;
        authorDisplayName: string;
        text: string;
        publishedAt: string;
    }) {
        if (!data.youtubeCommentId) {
            throw new BadRequestException('Missing YouTube comment ID');
        }

        // ✅ Check if comment already exists for this user & video
        const existingComment = await this.commentModel.findOne({
            where: {
                youtubeCommentId: data.youtubeCommentId,
                videoId: data.videoId,
                userEmail: data.userEmail
            }
        });

        if (existingComment) {
            this.logger.log(`⚠️ Comment already saved: ${existingComment.id}`);
            return existingComment;
        }

        // ✅ Only create if it's new
        const saved = await this.commentModel.create(data);
        this.logger.log(`✅ Saved new comment: ${saved.id}`);
        return saved;
    }

    async getCommentsByVideo(videoId: string) {
        if (!videoId.trim()) {
            throw new BadRequestException('Video ID required');
        }
        return this.commentModel.findAll({
            where: { videoId },
            order: [['publishedAt', 'DESC']]
        });
    }

    async getCommentsByUser(userEmail: string) {
        return this.commentModel.findAll({
            where: { userEmail },
            order: [['publishedAt', 'DESC']]
        });
    }

    async readAllCommentOnVideo(
        videoId: string,
        userEmail: string,
        nextPageToken?: string
    ) {
        this.logger.log(`Reading comments for video: ${videoId}`);

        try {
            const youtubeClient =
                await this.authService.getYoutubeClientByUserEmail(userEmail);

            const response = await youtubeClient.commentThreads.list({
                videoId,
                part: ['snippet', 'replies'],
                textFormat: 'plainText',
                maxResults: 20,
                pageToken: nextPageToken
            });

            return {
                comments: response.data.items,
                nextPageToken: response.data.nextPageToken
            };
        } catch (error) {
            const reason = error?.cause?.errors?.[0]?.reason;

            if (reason === 'commentsDisabled') {
                this.logger.warn(`⚠️ Comments disabled on video ${videoId}`);
                return {
                    comments: [],
                    nextPageToken: null
                };
            }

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
            const youtubeClient =
                await this.authService.getYoutubeClientByUserEmail(userEmail);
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
            const youtubeClient =
                await this.authService.getYoutubeClientByUserEmail(userEmail);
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
}
