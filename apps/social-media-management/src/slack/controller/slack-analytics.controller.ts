import { Controller, Logger } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { SlackAnalyticsService } from '../services';
import { ChannelAnalyticsDto } from '../dto/slack-analytics.dto';

@Controller()
export class SlackAnalyticsController {
    private readonly logger = new Logger(SlackAnalyticsController.name);

    constructor(
        private readonly slackAnalyticsService: SlackAnalyticsService
    ) {}

    @MessagePattern('slack.analytics.channelEngagement')
    async getChannelEngagement(@Payload() dto: ChannelAnalyticsDto) {
        this.logger.log(
            `Received channel engagement request for user ${dto.teamName}, channel ${dto.channelId}`
        );
        return await this.slackAnalyticsService.getChannelEngagement(
            dto.teamName,
            dto.channelId
        );
    }

    @MessagePattern('slack.listChannels')
    async listChannels(@Payload() data: { teamName: string }) {
        const { teamName } = data;
        return this.slackAnalyticsService.listChannels(teamName);
    }

    @MessagePattern('slack.analytics.topEngagedUsers')
    async getTopEngagedUsers(@Payload() dto: ChannelAnalyticsDto) {
        this.logger.log(
            `Received top engaged users request for user ${dto.teamName}, channel ${dto.channelId}`
        );
        return await this.slackAnalyticsService.getTopEngagedUsers(
            dto.teamName,
            dto.channelId
        );
    }

    @MessagePattern('slack.analytics.bestPostingTimes')
    async getBestPostingTimes(@Payload() dto: ChannelAnalyticsDto) {
        this.logger.log(
            `Received best posting times request for user ${dto.teamName}, channel ${dto.channelId}`
        );
        return await this.slackAnalyticsService.getBestPostingTimes(
            dto.teamName,
            dto.channelId
        );
    }
}
