import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { DiscordAuthService } from './discord-auth.service';

@Controller()
export class DiscordAuthController {
    constructor(private readonly discordAuthService: DiscordAuthService) {}

    @MessagePattern('discord.auth.generateUrl')
    async generateUrl(@Payload() state: string) {
        return await this.discordAuthService.generateAuthUrl(
            state || 'default'
        );
    }

    @MessagePattern('discord.auth.handleCallback')
    async handleCallback(@Payload() data: { code: string; userId: string }) {
        const { code, userId } = data;
        const result = await this.discordAuthService.handleCallback(
            code,
            userId
        );

        console.log('guilds', result);

        // You may return or publish an event with this data
        return {
            user: result.user,
            guilds: result.guilds
        };
    }

    @MessagePattern('discord.logout')
    async logout(@Payload() username: string) {
        return await this.discordAuthService.logoutDiscord(username);
    }

    @MessagePattern('discord.checkStatus')
    async checkStatus(@Payload() data: { userId: string }) {
        return await this.discordAuthService.checkStatusOfAllMyAccounts(
            data.userId
        );
    }
}
