import { TikTokAuthService, TikTokUserService } from '../services';
import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';

@Controller()
export class TikTokAuthController {
    constructor(
        private readonly tikTokAuthService: TikTokAuthService,
        private readonly tikTokUserService: TikTokUserService
    ) {}

    @MessagePattern('tiktok.getAuthUrl')
    async getAuthUrl(@Payload() payload: { state?: string }) {
        return await this.tikTokAuthService.getAuthUrl(payload.state);
    }

    @MessagePattern('tiktok.exchangeCodeForToken')
    async exchangeCodeForToken(
        @Payload() payload: { code: string; userId: string }
    ) {
        console.log('Received payload in controller:', payload);
        return this.tikTokAuthService.exchangeCodeForToken(
            payload.code,
            payload.userId
        );
    }

    @MessagePattern('tiktok.getTitikUserbyDisplayName')
    async refreshToken(@Payload() payload: { displayName: string }) {
        return this.tikTokUserService.getUserDisplayName(payload.displayName);
    }

    @MessagePattern('tiktok.logout')
    async logout(@Payload() payload: { displayName: string }) {
        return this.tikTokAuthService.logout(payload.displayName);
    }

    @MessagePattern('tiktok.checkStatusAllAccounts')
    async checkStatus(@Payload() payload: { userId: string }) {
        return this.tikTokAuthService.checkConnectionStatusOfAllAccounts(
            payload.userId
        );
    }

    @MessagePattern('tiktok.getAllUserAccounts')
    async getUserById(@Payload() data: { userId: string }) {
        const { userId } = data;
        return this.tikTokUserService.getAllUserAccounts(userId);
    }
}
