import { Controller, Injectable, Logger } from '@nestjs/common';
import { MessagePattern, Payload, RpcException } from '@nestjs/microservices';
import {
    YoutubeAuthService,
    YoutubePollingService,
    YoutubeCredentialsService
} from '../services';
// removed unused googleapis import

@Controller()
@Injectable()
export class YouTubeSelfAuth {
    private readonly logger = new Logger(YouTubeSelfAuth.name);

    constructor(
        private readonly youtubeAuth: YoutubeAuthService,
        private readonly youtubePoll: YoutubePollingService,
        private readonly youtubeCreds: YoutubeCredentialsService
    ) {}

    @MessagePattern('youtubeSelf.status')
    async getGoogleStatus(@Payload() data: { userId: string }) {
        const { userId } = data;
        return await this.youtubeAuth.checkStatusOfAllMyAccounts(userId);
    }

    @MessagePattern('youtube.create.and.authN')
    async addCredentialNAuthN(
        @Payload()
        data: {
            userId: string;
            clientId: string;
            clientSecret: string;
            projectId: string;
        }
    ) {
        const { userId, clientId, clientSecret, projectId } = data;
        // Validate payload (never log secrets)
        if (
            ![userId, clientId, clientSecret, projectId].every(
                (v) => typeof v === 'string' && v.trim()
            )
        ) {
            this.logger.error(
                'Invalid payload for youtube.create.and.authN',
                undefined,
                YouTubeSelfAuth.name
            );
            throw new RpcException({
                message:
                    'Invalid payload: userId, clientId, clientSecret, and projectId are required',
                code: 'BAD_REQUEST'
            });
        }
        try {
            await this.youtubeCreds.saveUserCredentials(
                userId,
                clientId,
                clientSecret
            );
            return this.youtubeAuth.generateAuthUrl(
                userId,
                projectId,
                clientId,
                clientSecret
            );
        } catch (error) {
            this.logger.error(
                `Failed to initialize YouTube auth: ${error.message}`,
                error.stack,
                YouTubeSelfAuth.name
            );
            throw new RpcException({
                message: 'Failed to initialize YouTube auth',
                details: error.message,
                code: 'INTERNAL_ERROR'
            });
        }
    }

    @MessagePattern('youtube.callback')
    async youtubecallback(@Payload() data: { code: string; userId }) {
        return await this.youtubeAuth.handleCallback(data.userId, data.code);
    }

    @MessagePattern('youtube.readComments')
    async readAllVideoComments(@Payload() data: { email: string }) {
        // Validate payload
        if (!data || typeof data.email !== 'string' || !data.email.trim()) {
            this.logger.error(
                'Invalid payload for youtube.readComments',
                JSON.stringify(data)
            );
            throw new RpcException({
                message:
                    'Invalid payload: email is required and must be a non-empty string',
                code: 'BAD_REQUEST'
            });
        }
        try {
            return await this.youtubePoll.readCommentsOnAllVideos(data.email);
        } catch (error) {
            this.logger.error(
                `Failed to read comments: ${error.message}`,
                error.stack
            );
            throw new RpcException({
                message: 'Failed to read comments',
                details: error.message,
                code: 'INTERNAL_ERROR'
            });
        }
    }

    @MessagePattern('youtube.logout.selfAuth')
    async logoutYoutubeSelfAuth(@Payload() data: { userEmail: string }) {
        return await this.youtubePoll.stopYoutubePolling(data.userEmail);
    }
}
