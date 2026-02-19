import { Controller, Logger } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { SlackMessageService } from '../services';
@Controller()
export class SlackMessageController {
    private readonly logger = new Logger(SlackMessageController.name);

    constructor(private readonly slackMessageService: SlackMessageService) {}

    /** 🔹 List all channels */
    @MessagePattern('slack.listChannels')
    async listChannels(@Payload() data: { teamName: string }) {
        try {
            return await this.slackMessageService.listChannels(data.teamName);
        } catch (error) {
            this.logger.error(
                `Error listing channels for ${data.teamName}`,
                error.stack
            );
            throw error;
        }
    }

    /** 🔹 Read messages from a channel */
    @MessagePattern('slack.readChannelMessages')
    async readMessages(
        @Payload() data: { teamName: string; channelId: string }
    ) {
        try {
            return await this.slackMessageService.readMessages(
                data.teamName,
                data.channelId
            );
        } catch (error) {
            this.logger.error(
                `Error reading messages for ${data.teamName}`,
                error.stack
            );
            throw error;
        }
    }

    /** 🔹 Send a message */
    @MessagePattern('slack.sendChannelMessage')
    async sendMessage(
        @Payload() data: { teamName: string; channelId: string; text: string }
    ) {
        try {
            return await this.slackMessageService.sendMessage(
                data.teamName,
                data.channelId,
                data.text
            );
        } catch (error) {
            this.logger.error(
                `Error sending message for ${data.teamName}`,
                error.stack
            );
            throw error;
        }
    }

    /** 🔹 Reply to a message (optional: include thread_ts if available) */
    @MessagePattern('slack.replyToChannelMessage')
    async replyToMessage(
        @Payload()
        data: {
            teamName: string;
            channelId: string;
            text: string;
            thread_ts?: string;
        }
    ) {
        try {
            return await this.slackMessageService.replyToMessage(
                data.teamName,
                data.channelId,
                data.text
            );
        } catch (error) {
            this.logger.error(
                `Error replying to message for ${data.teamName}`,
                error.stack
            );
            throw error;
        }
    }

    /** 🔹 Add the app (bot) to a channel */
    @MessagePattern('slack.addAppToChannel')
    async addAppToChannel(
        @Payload() data: { teamName: string; channelId: string }
    ) {
        try {
            return await this.slackMessageService.addAppToChannel(
                data.teamName,
                data.channelId
            );
        } catch (error) {
            this.logger.error(
                `Error adding app to channel for ${data.teamName}`,
                error.stack
            );
            throw error;
        }
    }
}
