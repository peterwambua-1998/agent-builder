import { MessagePattern, Payload } from '@nestjs/microservices';
import { SlackServices } from '../services';
import { Controller } from '@nestjs/common';
import {
    SlackDtoUser,
    SlackDtoMessage,
    SlackDtoSendMessage
} from '../dto/slack.dto';

@Controller()
export class SlackController {
    constructor(private readonly slackServices: SlackServices) {}

    @MessagePattern('slack.getUserByTeamName')
    async getUser(@Payload() data: SlackDtoUser) {
        const { teamName } = data;
        return this.slackServices.getSlackUserByTeamName(teamName);
    }

    @MessagePattern('slack.listChannels')
    async listChannels(@Payload() data: SlackDtoUser) {
        const { teamName } = data;
        return this.slackServices.listChannels(teamName);
    }

    @MessagePattern('slack.readChannelMessages')
    async readMessages(@Payload() data: SlackDtoMessage) {
        const { teamName, channelId } = data;
        return this.slackServices.readMessages(teamName, channelId);
    }

    @MessagePattern('slack.sendChannelMessage')
    async sendMessage(@Payload() data: SlackDtoSendMessage) {
        const { teamName, channelId, text } = data;
        return this.slackServices.sendMessage(teamName, channelId, text);
    }

    @MessagePattern('slack.logoutUser')
    async logoutUser(@Payload() data: SlackDtoUser) {
        const { teamName } = data;
        return this.slackServices.removeUser(teamName);
    }

    @MessagePattern('slack.listenForEvents')
    async listenForEvents(@Payload() data: any) {
        return this.slackServices.listenForEvents(data);
    }

    @MessagePattern('slack.addAppToChannel')
    async addAppToChannel(
        @Payload() data: { teamName: string; channelId: string }
    ) {
        const { teamName, channelId } = data;
        return this.slackServices.addAppToChannel(teamName, channelId);
    }
    /**
     * Returns a Slack client for a user with the given team name.
     * @param {string} teamName - The name of the Slack team.
     * @returns {Promise<WebClient>} - A promise which resolves to a Slack client.
     */
    @MessagePattern('slack.getClientByTeamName')
    async getClientByUserId(@Payload() data: { teamName: string }) {
        const { teamName } = data;
        return this.slackServices.getSlackClient(teamName);
    }
}
