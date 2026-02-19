import { Controller, HttpException, HttpStatus } from '@nestjs/common';
import { MessagePattern, Payload, RpcException } from '@nestjs/microservices';
import { YoutubeCredentialsService, YoutubeService } from '../services';
import { UserEmailDto } from '../../dto/google.dto';

@Controller()
export class YoutubeController {
    constructor(
        private readonly youtubeService: YoutubeService,
        private readonly youtubeCredentailsService: YoutubeCredentialsService
    ) {}

    @MessagePattern('youtube.checkCredentials')
    async checkYouTubeCredentials(@Payload() data: { email: string }) {
        const { email } = data;
        return await this.youtubeCredentailsService.getUserCredentials({
            email
        });
    }

    @MessagePattern('youtube.getChannelDetails')
    async getChannelDetails(@Payload() userEmail: string) {
        return this.handleRequest(() =>
            this.youtubeService.getMyChannelDetails({ userEmail })
        );
    }

    @MessagePattern('youtube.getMyVideos')
    async getMyVideos(
        @Payload() data: { userEmail: string; pageToken?: string }
    ) {
        console.log(data, 22222222222222222222222222);
        return this.handleRequest(() =>
            this.youtubeService.getMyVideosWithStats(
                data.userEmail,
                data.pageToken
            )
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
        return this.handleRequest(() =>
            this.youtubeService.readAllCommentOnVideo(
                data.videoId,
                data.userEmail,
                data.nextPageToken
            )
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
        return this.handleRequest(() =>
            this.youtubeService.addACommenttoVideo(
                data.videoId,
                data.commentText,
                data.userEmail
            )
        );
    }

    @MessagePattern('youtube.deleteComment')
    async deleteComment(
        @Payload() data: { commentId: string; userEmail: string }
    ) {
        return this.handleRequest(() =>
            this.youtubeService.deleteAcommentonVideo(
                data.commentId,
                data.userEmail
            )
        );
    }

    @MessagePattern('youtube.deleteUser')
    async deleteYoutubeUser(@Payload() userEmail: string) {
        return this.handleRequest(() =>
            this.youtubeService.deleteYoutubeUser(userEmail)
        );
    }

    private async handleRequest<T>(callback: () => Promise<T>): Promise<T> {
        try {
            return await callback();
        } catch (error) {
            const message = error?.message ?? 'An unexpected error occurred';
            const status =
                error instanceof HttpException
                    ? error.getStatus()
                    : HttpStatus.BAD_REQUEST;
            throw new RpcException({ message, status });
        }
    }
}
