import { Controller, HttpException, HttpStatus } from '@nestjs/common';
import { MessagePattern, Payload, RpcException } from '@nestjs/microservices';
import {
    YoutubeVideoService,
    YoutubeStatsService,
    YoutubeCommentService
} from '../services';

@Controller()
export class YoutubeVideoController {
    constructor(
        private readonly youtubeService: YoutubeVideoService,
        private readonly youtubeStatsService: YoutubeStatsService,
        private readonly youtubeCommentService: YoutubeCommentService
    ) {}

    @MessagePattern('youtube.getMyVideos')
    async getMyVideos(
        @Payload() data: { userEmail: string; pageToken?: string }
    ) {
        const { userEmail, pageToken } = data;
        return this.youtubeStatsService.getMyVideosWithStats(
            userEmail,
            pageToken
        );
    }

    @MessagePattern('youtube.readComments.onVideo')
    async readComments(
        @Payload()
        data: {
            videoId: string;
            userEmail: string;
            nextPageToken?: string;
        }
    ) {
        const { videoId, userEmail, nextPageToken } = data;
        return this.youtubeCommentService.readAllCommentOnVideo(
            videoId,
            userEmail,
            nextPageToken
        );
    }

    @MessagePattern('youtube.addComment')
    async addComment(
        @Payload()
        data: {
            videoId: string;
            commentText: string;
            userEmail: string;
        }
    ) {
        return this.youtubeCommentService.addACommenttoVideo(
            data.videoId,
            data.commentText,
            data.userEmail
        );
    }

    @MessagePattern('youtube.deleteComment')
    async deleteComment(
        @Payload() data: { commentId: string; userEmail: string }
    ) {
        return this.youtubeCommentService.deleteAcommentonVideo(
            data.commentId,
            data.userEmail
        );
    }
}
