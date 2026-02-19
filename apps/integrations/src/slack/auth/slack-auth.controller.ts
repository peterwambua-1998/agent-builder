import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { SlackAuthService } from './slack-auth.service';

@Controller()
export class SlackAuthController {
    constructor(private readonly slackAuthService: SlackAuthService) {}

    @MessagePattern('slack.login')
    async redirectToSlack(@Payload() state: string = ''): Promise<string> {
        return await this.slackAuthService.getAuthUrl(state);
    }

    @MessagePattern('slack.callback')
    async handleCallback(@Payload() data: { code: string; userId: string }) {
        if (!data.code || !data.userId) {
            throw new Error('Invalid Slack callback data');
        }
        return await this.slackAuthService.exchangeCodeForToken(data);
    }

    @MessagePattern('slack.logout')
    async logout(@Payload() data: { teamName: string }) {
        return await this.slackAuthService.logOutSlack(data.teamName);
    }

    @MessagePattern('slack.status')
    async getSlackStatus(@Payload() data: { userId: string }) {
        return this.slackAuthService.checkStatusofAllMYAccounts(data.userId);
    }
}
