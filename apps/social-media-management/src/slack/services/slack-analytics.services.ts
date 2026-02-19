import {
    Injectable,
    Logger,
    InternalServerErrorException
} from '@nestjs/common';
import { WebClient } from '@slack/web-api';
import { SlackAuthService } from './slack-auth.service';

@Injectable()
export class SlackAnalyticsService {
    private readonly logger = new Logger(SlackAnalyticsService.name);

    constructor(private readonly slackAuthService: SlackAuthService) {}

    /**
     * Helper to calculate engagement metrics for a channel's message history.
     */
    private async calculateEngagementMetrics(
        client: any,
        channelId: string,
        messages: any[]
    ): Promise<{
        messageCount: number;
        reactionCount: number;
        threadCount: number;
    }> {
        let messageCount = 0;
        let reactionCount = 0;
        let threadCount = 0;
        for (const message of messages) {
            messageCount++;
            if (message.reactions) {
                reactionCount += message.reactions.reduce(
                    (acc, r) => acc + (r.count ?? 0),
                    0
                );
            }
            if (message.thread_ts) {
                try {
                    const replies = await client.conversations.replies({
                        channel: channelId,
                        ts: message.thread_ts
                    });
                    threadCount += (replies.messages?.length || 1) - 1; // exclude root message
                } catch (err) {
                    this.logger.warn(
                        `Failed to fetch thread replies for ts=${message.thread_ts}: ${err.message}`
                    );
                }
            }
        }
        return { messageCount, reactionCount, threadCount };
    }

    /** Fetch marketing engagement metrics for a channel */
    async getChannelEngagement(teamName: string, channelId: string) {
        const client = await this.slackAuthService.getSlackClient(teamName);
        const channelInfo = await this.getChannelInfo(client, channelId);
        const messages = await this.getChannelMessages(client, channelId, 100);
        const metrics = await this.calculateEngagementMetrics(
            client,
            channelId,
            messages
        );
        this.logger.log(
            `Engagement for channel ${channelInfo?.name}: messages=${metrics.messageCount}, reactions=${metrics.reactionCount}, threads=${metrics.threadCount}`
        );
        return [{ channel: channelInfo?.name, ...metrics }];
    }

    /**
     * Helper to calculate user engagement from message history.
     */
    private calculateUserEngagement(messages: any[]): Record<string, number> {
        const userEngagement: Record<string, number> = {};
        for (const message of messages) {
            if (message.user) {
                let engagement = 1; // message itself counts as 1
                if (message.reactions) {
                    engagement += message.reactions.reduce(
                        (acc, r) => acc + (r.count ?? 0),
                        0
                    );
                }
                userEngagement[message.user] =
                    (userEngagement[message.user] || 0) + engagement;
            }
        }
        return userEngagement;
    }

    /** Identify top engaged users across channels */
    async getTopEngagedUsers(teamName: string, channelId: string) {
        const client = await this.slackAuthService.getSlackClient(teamName);
        const messages = await this.getChannelMessages(client, channelId, 100);
        const userEngagement = this.calculateUserEngagement(messages);
        this.logger.log(
            `Calculated engagement for ${Object.keys(userEngagement).length} users in channel ${channelId}`
        );
        return Object.entries(userEngagement)
            .map(([user, engagement]) => ({ user, engagement }))
            .sort((a, b) => b.engagement - a.engagement)
            .slice(0, 10);
    }

    /**
     * Helper to calculate best posting times from message history.
     */
    private calculateBestPostingTimes(
        messages: any[]
    ): { hour: number; count: number }[] {
        const hourCounts: Record<number, number> = {};
        for (const message of messages) {
            const ts = parseFloat(message.ts || '0') * 1000;
            const hour = new Date(ts).getHours();
            hourCounts[hour] = (hourCounts[hour] || 0) + 1;
        }
        return Object.entries(hourCounts)
            .map(([hour, count]) => ({ hour: Number(hour), count }))
            .sort((a, b) => b.count - a.count);
    }

    /** Find the best time to post based on historical activity */
    async getBestPostingTimes(teamName: string, channelId: string) {
        const client = await this.slackAuthService.getSlackClient(teamName);
        const messages = await this.getChannelMessages(client, channelId, 200);
        const bestTimes = this.calculateBestPostingTimes(messages);
        this.logger.log(`Calculated posting times for channel ${channelId}`);
        return bestTimes;
    }

    /** List all channels the user has access to */
    async listChannels(teamName: string) {
        const client = await this.slackAuthService.getSlackClient(teamName);
        const result = await client.conversations.list({
            types: 'public_channel,private_channel',
            limit: 50
        });
        return result.channels || [];
    }

    // Slack client retrieval is now handled by SlackAuthService

    private async getChannelInfo(client: WebClient, channelId: string) {
        const info = await client.conversations.info({ channel: channelId });
        return info.channel;
    }

    private async getChannelMessages(
        client: WebClient,
        channelId: string,
        limit: number
    ) {
        const history = await client.conversations.history({
            channel: channelId,
            limit
        });
        return history.messages || [];
    }
}
