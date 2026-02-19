import { Controller, Logger } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { YoutubeCommentService } from '../services';

@Controller()
export class YoutubeCommentController {
    private readonly logger = new Logger(YoutubeCommentController.name);

    constructor(private readonly commentsService: YoutubeCommentService) {}

    @MessagePattern('youtube.fetch.new.comments.withMentions')
    async fetchNewComments(
        @Payload()
        data: {
            userEmail: string;
            userId: string;
            page?: number;
            limit?: number;
        }
    ) {
        const page = data.page ?? 1;
        const limit = data.limit ?? 20;

        return this.commentsService.fetchNewCommentsForUserandMention(
            data.userEmail,
            data.userId,
            page,
            limit
        );
    }

    @MessagePattern('youtube.get.comments.by.video')
    async getCommentsByVideo(@Payload() data: { videoId: string }) {
        return this.commentsService.getCommentsByVideo(data.videoId);
    }

    @MessagePattern('youtube.get.comments.by.user')
    async getCommentsByUser(@Payload() data: { userId: string }) {
        return this.commentsService.getCommentsByUser(data.userId);
    }

    @MessagePattern('youtube.read.video.comments')
    async readAllComments(
        @Payload()
        data: {
            videoId: string;
            userEmail: string;
            nextPageToken?: string;
        }
    ) {
        return this.commentsService.readAllCommentOnVideo(
            data.videoId,
            data.userEmail,
            data.nextPageToken
        );
    }

    @MessagePattern('youtube.comment.add')
    async addComment(
        @Payload() data: { videoId: string; text: string; userEmail: string }
    ) {
        return this.commentsService.addACommenttoVideo(
            data.videoId,
            data.text,
            data.userEmail
        );
    }

    @MessagePattern('youtube.comment.delete')
    async deleteComment(
        @Payload() data: { commentId: string; userEmail: string }
    ) {
        return this.commentsService.deleteAcommentonVideo(
            data.commentId,
            data.userEmail
        );
    }
}
