import {
    Injectable,
    Logger,
    InternalServerErrorException
} from '@nestjs/common';
import { WebClient } from '@slack/web-api';
import { SlackAuthService } from './slack-auth.service';

@Injectable()
export class SlackMessageService {
    private readonly logger = new Logger(SlackMessageService.name);

    constructor(private readonly slackAuthService: SlackAuthService) {}
    /** List all channels the user has access to */
    async listChannels(teamName: string) {
        try {
            const client = await this.slackAuthService.getSlackClient(teamName);
            if (!client)
                throw new Error(
                    'User not found or not authenticated with Slack'
                );
            await client.conversations.list({});
            const result = await client.conversations.list({
                types: 'public_channel,private_channel',
                limit: 50
            });
            return result.channels || [];
        } catch (error) {
            this.logger.error(
                `Failed to list channels for user: ${teamName}`,
                error.stack
            );
            throw new Error('Failed to list Slack channels');
        }
    }

    /** Read latest messages from a channel */
    async readMessages(teamName: string, channelId: string) {
        try {
            const client = await this.slackAuthService.getSlackClient(teamName);
            if (!client)
                throw new Error(
                    'User not found or failed to authenticate with Slack'
                );
            const result = await client.conversations.history({
                channel: channelId,
                limit: 20
            });
            return result.messages || [];
        } catch (error) {
            this.logger.error(
                `Failed to read messages for user: ${teamName}, channel: ${channelId}`,
                error.stack
            );
            throw new Error(`Failed to read Slack messages: ${error.message}`);
        }
    }

    /** Send a message to a channel */
    async sendMessage(teamName: string, channelId: string, text: string) {
        try {
            const client = await this.slackAuthService.getSlackClient(teamName);
            if (!client)
                throw new Error(
                    'User not found or not authenticated with Slack'
                );
            const result = await client.chat.postMessage({
                channel: channelId,
                text
            });
            return result;
        } catch (error) {
            this.logger.error(
                `Failed to send message for user: ${teamName}, channel: ${channelId}`,
                error.stack
            );
            throw new Error('Failed to send Slack message');
        }
    }

    async replyToMessage(teamName: string, channelId: string, text: string) {
        try {
            const client = await this.slackAuthService.getSlackClient(teamName);
            if (!client)
                throw new Error(
                    'User not found or not authenticated with Slack'
                );
            const result = await client.chat.postMessage({
                channel: channelId,
                text
            });
            return result;
        } catch (error) {
            this.logger.error(
                `Failed to reply to message for user: ${teamName}, channel: ${channelId}`,
                error.stack
            );
            throw new Error('Failed to reply to Slack message');
        }
    }

    async addAppToChannel(teamName: string, channelId: string) {
        try {
            const client = await this.slackAuthService.getSlackClient(teamName);
            if (!client)
                throw new Error(
                    'User not found or not authenticated with Slack'
                );
            const result = await client.conversations.join({
                channel: channelId
            });
            return result;
        } catch (error) {
            this.logger.error(
                `Failed to add app to channel for user: ${teamName}, channel: ${channelId}`,
                error.stack
            );
            throw new Error('Failed to add app to Slack channel');
        }
    }
}
