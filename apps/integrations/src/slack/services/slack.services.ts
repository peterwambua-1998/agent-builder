import { SlackUser } from '../slack.model';
import { InjectModel } from '@nestjs/sequelize';
import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { WebClient } from '@slack/web-api';
import { access } from 'fs';

@Injectable()
export class SlackServices {
    constructor(
        @InjectModel(SlackUser)
        private slackUserModel: typeof SlackUser
    ) {
        this.logger = new Logger(SlackServices.name);
    }

    private readonly logger: Logger;

    /** Save or update user + token */
    async saveUser2Database(
        UserId: string,
        accessToken: string,
        teamId: string,
        teamName: string
    ) {
        try {
            const user = await this.slackUserModel.upsert({
                UserId,
                teamId,
                teamName,
                accessToken
            });

            return 'Successfully Created or Updated';
        } catch (error) {
            this.logger.error(`Failed to save user: ${UserId}`, error.stack);
            throw new Error(
                `Failed to save or update Slack user: ${error.message}`
            );
        }
    }

    // list to events
    async listenForEvents(data: any) {
        try {
            if (data.type === 'url_verification') {
                return { challenge: data.challenge };
            }
            this.logger.log(`Slack event received: ${JSON.stringify(data)}`);
            const event = data.event;
            if (event && event.type === 'message' && !event.bot_id) {
                this.logger.log(
                    `💬 New message from ${event.user}: ${event.text}`
                );
            }
        } catch (error) {
            this.logger.error('Error processing Slack event', error.stack);
            throw new Error(`Error processing Slack event: ${error.message}`);
        }
    }

    async getSlackUserByTeamName(teamName: string): Promise<SlackUser> {
        try {
            const user = await this.slackUserModel.findOne({
                where: { teamName: teamName }
            });
            if (!user) {
                throw new NotFoundException(
                    `Slack user with ID ${teamName} not found`
                );
            }
            return user;
        } catch (error) {
            this.logger.error(
                `Failed to get Slack user: ${teamName}`,
                error.stack
            );
            throw new Error(`Failed to get Slack user: ${error.message}`);
        }
    }

    /** Create a WebClient for a given user */
    async getSlackClient(teamName: string): Promise<WebClient | null> {
        try {
            const user = await this.getSlackUserByTeamName(teamName);
            return new WebClient(user.accessToken);
        } catch (error) {
            this.logger.error(
                `Failed to create Slack client for user: ${teamName}`,
                error.stack
            );
            return null;
        }
    }

    /** List all channels the user has access to */
    async listChannels(teamName: string) {
        try {
            const client = await this.getSlackClient(teamName);
            if (!client)
                throw new Error(
                    'User not found or not authenticated with Slack'
                );
            console.log('slack team', await client.auth.teams.list());
            await client.conversations.list({});
            const result = await client.conversations.list({
                types: 'public_channel',
                limit: 50
            });
            console.log('slack channels', result);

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
            const client = await this.getSlackClient(teamName);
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
            const client = await this.getSlackClient(teamName);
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
            console.log(error);

            this.logger.error(
                `Failed to send message for user: ${teamName}, channel: ${channelId}`,
                error.stack
            );
            throw new Error('Failed to send Slack message');
        }
    }

    async replyToMessage(teamName: string, channelId: string, text: string) {
        try {
            const client = await this.getSlackClient(teamName);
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

    async removeUser(teamName: string) {
        try {
            const user = await this.getSlackUserByTeamName(teamName);
            if (user) {
                await user.destroy();
                return 'User removed successfully';
            }
            return 'User not found';
        } catch (error) {
            this.logger.error(
                `Failed to remove user: ${teamName}`,
                error.stack
            );
            throw new Error(`Failed to remove Slack user: ${error.message}`);
        }
    }

    async addAppToChannel(teamName: string, channelId: string) {
        try {
            const client = await this.getSlackClient(teamName);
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

    async findAllMyAccounts(userId: string) {
        // Missing `.findAll` — should call the model method
        return await await this.slackUserModel.findAll({
            where: { UserId: userId }
        });
    }
}
