import { Injectable, NotFoundException } from '@nestjs/common';
import { YoutubeService } from './youtube.service';
import { YoutubeAuthService } from './youtTubeAuth.serivice';
import { Cron } from '@nestjs/schedule';
import { InjectModel } from '@nestjs/sequelize';
import { YoutubeCredential } from '../models';
import { VideoCommentState } from '../models/video-comment-state';
import { youtube_v3 } from 'googleapis';
import { GoogleServices } from '../../google.services';

@Injectable()
export class YoutubePollingService {
    constructor(
        private readonly youtubeService: YoutubeService,
        private readonly googleservice: GoogleServices,
        private readonly youtubeAuthService: YoutubeAuthService,
        @InjectModel(YoutubeCredential)
        private readonly youtubeCredentialModel: typeof YoutubeCredential,
        @InjectModel(VideoCommentState)
        private readonly videoCommentStateModel: typeof VideoCommentState
    ) { }

    async pollYoutubeComments(videoId: string, userEmail: string) {
        const comments = await this.youtubeService.readAllCommentOnVideo(
            videoId,
            userEmail
        );
        return comments;
    }

    async getComments(email: string, videoId: string) {
        const youtube = await this.youtubeAuthService.getYouTubeClient(email);

        const response = await youtube.commentThreads.list({
            part: ['snippet'],
            videoId,
            maxResults: 20
        });

        return response.data.items?.map((item) => ({
            author: item.snippet?.topLevelComment?.snippet?.authorDisplayName,
            text: item.snippet?.topLevelComment?.snippet?.textDisplay,
            publishedAt: item.snippet?.topLevelComment?.snippet?.publishedAt
        }));
    }

    /**
     * List all channels of an authenticated user
     */
    async listUserChannels(email: string) {
        console.log('listing ............... ');
        const youtube = await this.youtubeAuthService.getYouTubeClient(email);

        const response = await youtube.channels.list({
            part: ['snippet', 'contentDetails'],
            mine: true, // gets channels of the authenticated user
            maxResults: 50
        });
        console.log(response);
        return response.data.items?.map((channel) => ({
            id: channel.id,
            title: channel.snippet?.title,
            description: channel.snippet?.description,
            thumbnails: channel.snippet?.thumbnails,
            uploadsPlaylistId: channel.contentDetails?.relatedPlaylists?.uploads
        }));
    }

    /**
     * List all videos in a given channel (using its uploads playlist)
     */
    async listVideosInChannel(userEmail: string, channelId: string) {
        const youtube =
            await this.youtubeAuthService.getYouTubeClient(userEmail);

        // First get the uploads playlist for that channel
        const channelResponse = await youtube.channels.list({
            part: ['contentDetails'],
            id: [channelId]
        });

        const uploadsPlaylistId =
            channelResponse.data.items?.[0]?.contentDetails?.relatedPlaylists
                ?.uploads;

        if (!uploadsPlaylistId) {
            throw new Error(
                'Uploads playlist not found for channel: ' + channelId
            );
        }

        // Now fetch all videos from that uploads playlist
        const videos: any[] = [];
        let nextPageToken: string | undefined = undefined;

        do {
            const playlistResponse = await youtube.playlistItems.list({
                part: ['snippet', 'contentDetails'],
                playlistId: uploadsPlaylistId,
                maxResults: 50,
                pageToken: nextPageToken
            });

            playlistResponse.data.items?.forEach((item) => {
                videos.push({
                    videoId: item.contentDetails?.videoId,
                    title: item.snippet?.title,
                    description: item.snippet?.description,
                    publishedAt: item.contentDetails?.videoPublishedAt,
                    thumbnails: item.snippet?.thumbnails
                });
            });

            nextPageToken = playlistResponse.data.nextPageToken ?? undefined;
        } while (nextPageToken);

        return videos;
    }

    async readNewCommentFromAdmin(userEmail: string) {
        const youtubeClient = await this.youtubeService.getYoutubeClient({
            userEmail
        });

        // Step 3: Get all uploaded videos
        const videos = await this.youtubeService.getMyVideos(userEmail);
        if (!Array.isArray(videos) || !videos.length) {
            return 'No videos found for this user';
        }

        const comments = await Promise.all(
            videos.map(async (video: any) => {
                const videoComments = await this.getNewComments(
                    userEmail,
                    video.videoId,
                    youtubeClient
                );

                return {
                    videoId: video.videoId,
                    title: video.title,
                    comments: videoComments
                };
            })
        );
        return comments;
    }

    async readCommentsOnAllVideos(userEmail: string) {
        const youtubeUser = await this.youtubeCredentialModel.findOne({
            where: { userEmail }
        });
        if (!youtubeUser || !youtubeUser.email)
            throw new Error('User not found');
        const allChannels = await this.listUserChannels(userEmail);
        const videosByChannel = await Promise.all(
            allChannels?.map((channel) =>
                this.listVideosInChannel(userEmail, channel.id!)
            ) || []
        );
        const videos = videosByChannel.flat();
        if (!Array.isArray(videos) || videos.length === 0) {
            return 'No videos found';
        }

        console.log('reading commentsfrom videos', '.................');
        const youtube =
            await this.youtubeAuthService.getYouTubeClient(userEmail);
        const comments = await Promise.all(
            videos.map(async (video: any) => {
                const videoComments = await this.getNewComments(
                    userEmail,
                    video.videoId,
                    youtube
                );

                return {
                    videoId: video.videoId,
                    title: video.title,
                    comments: videoComments
                };
            })
        );
        return comments;
    }

    // @Cron('* * * * *')  // runs every minute
    async pollYoutubeCommentsOnAllVideos() {
        const users = await this.youtubeCredentialModel.findAll();
        if (!Array.isArray(users) || users.length === 0) {
            return 'No users found with personal credentials';
        }

        // get admin credential users
        const userWithAdminCred =
            await this.googleservice.findAllUserByService('youtube');

        // fetch comments using admin credentials
        const commentsFromAdminCredUser = await Promise.all(
            userWithAdminCred.map(async (user: any) => {
                const comments = await this.readNewCommentFromAdmin(user.email);
                return {
                    userEmail: user.email,
                    comments
                };
            })
        );

        // fetch comments using normal user credentials
        const commentsFromUsers = await Promise.all(
            users.map(async (user: any) => {
                const userComments = await this.readCommentsOnAllVideos(
                    user.email
                );
                return {
                    userEmail: user.email,
                    comments: userComments
                };
            })
        );

        // merge both arrays
        return [...commentsFromUsers, ...commentsFromAdminCredUser];
    }

    async stopYoutubePolling(userEmail: string) {
        await this.youtubeCredentialModel.destroy({ where: { email: userEmail } });
        return 'deleted Successfuly'
    }

    /**
     * Get or create comment state for a video
     */
    private async getOrCreateVideoState(
        userEmail: string,
        videoId: string,
        publishedAt?: string
    ): Promise<VideoCommentState> {
        const [state, created] = await this.videoCommentStateModel.findOrCreate(
            {
                where: { userEmail, videoId },
                defaults: {
                    userEmail,
                    videoId,
                    lastCommentTimestamp: publishedAt
                        ? new Date(publishedAt)
                        : new Date(),
                    lastPollTime: new Date(),
                    commentCount: 0
                }
            }
        );

        if (created) {
            console.log(
                `Created new comment state for user ${userEmail}, video ${videoId}`
            );
        }

        return state;
    }

    /**
     * Update comment state after polling
     */
    private async updateVideoState(
        userEmail: string,
        videoId: string,
        newCommentCount: number,
        latestTimestamp?: string
    ): Promise<void> {
        const updateData: any = {
            lastPollTime: new Date(),
            commentCount: newCommentCount
        };

        if (latestTimestamp) {
            updateData.lastCommentTimestamp = new Date(latestTimestamp);
        }

        await this.videoCommentStateModel.update(updateData, {
            where: { userEmail: userEmail, videoId }
        });
    }

    /**
     * Get only NEW comments for a video since last poll
     */
    async getNewComments(
        userEmail: string,
        videoId: string,
        youtube: youtube_v3.Youtube
    ): Promise<any[]> {
        // Get last known state
        const state = await this.getOrCreateVideoState(userEmail, videoId);
        const lastTimestamp = state.lastCommentTimestamp;

        const newComments: any[] = [];
        let nextPageToken: string | undefined = undefined;

        try {
            do {
                const response = await youtube.commentThreads.list({
                    part: ['snippet'],
                    videoId,
                    maxResults: 100,
                    order: 'time',
                    pageToken: nextPageToken
                });

                const comments =
                    response.data.items?.map((item) => {
                        const snippet = item.snippet?.topLevelComment?.snippet;
                        return {
                            commentId: item.snippet?.topLevelComment?.id,
                            author: snippet?.authorDisplayName,
                            text: snippet?.textDisplay,
                            publishedAt: snippet?.publishedAt,
                            videoId
                        };
                    }) || [];

                // Manual filtering by timestamp
                const filtered = lastTimestamp
                    ? comments.filter(
                        (c) =>
                            new Date(c.publishedAt) > new Date(lastTimestamp)
                    )
                    : comments;

                newComments.push(...filtered);

                nextPageToken = response.data.nextPageToken ?? undefined;
            } while (nextPageToken);

            // Update DB state
            if (newComments.length > 0) {
                const latestTimestamp = newComments[0].publishedAt; // newest is first because of order=time
                await this.updateVideoState(
                    userEmail,
                    videoId,
                    state.commentCount + newComments.length,
                    latestTimestamp
                );
            } else {
                await this.updateVideoState(
                    userEmail,
                    videoId,
                    state.commentCount
                );
            }

            return newComments;
        } catch (error) {
            console.error(
                `Error getting new comments for video ${videoId}:`,
                error
            );
            return [];
        }
    }
}
