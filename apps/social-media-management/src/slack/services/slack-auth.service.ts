import {
    Injectable,
    Logger,
    Inject,
    InternalServerErrorException
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { WebClient } from '@slack/web-api';

@Injectable()
export class SlackAuthService {
    private readonly logger = new Logger(SlackAuthService.name);
    constructor(
        @Inject('INTEGRATIONS_SERVICE')
        private readonly integrationsService: ClientProxy
    ) {}

    async getSlackClient(teamName: string): Promise<WebClient> {
        try {
            const result = await firstValueFrom(
                this.integrationsService.send('slack.getUserByTeamName', {
                    teamName
                })
            );
            if (!result?.token) {
                this.logger.warn(`No Slack token for user ${teamName}`);
                throw new InternalServerErrorException(
                    'User not authenticated with Slack'
                );
            }
            return new WebClient(result.token);
        } catch (error) {
            this.logger.error(
                `Failed to get Slack client for user ${teamName}: ${error.message}`,
                error.stack
            );
            throw new InternalServerErrorException(
                'Failed to get Slack client'
            );
        }
    }
}
