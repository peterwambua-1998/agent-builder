import {
    Injectable,
    Logger,
    InternalServerErrorException
} from '@nestjs/common';
import { SlackServices } from './slack.services';

@Injectable()
export class SlackAnalyticsService {
    private readonly logger = new Logger(SlackAnalyticsService.name);

    constructor(private readonly slackServices: SlackServices) {}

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
        try {
            const client = await this.slackServices.getSlackClient(teamName);
            if (!client) {
                this.logger.warn(`No Slack client for user ${teamName}`);
                return [];
            }
            const channelInfo = await client.conversations.info({
                channel: channelId
            });
            const history = await client.conversations.history({
                channel: channelId,
                limit: 100
            });
            const metrics = await this.calculateEngagementMetrics(
                client,
                channelId,
                history.messages || []
            );
            this.logger.log(
                `Engagement for channel ${channelInfo.channel?.name}: messages=${metrics.messageCount}, reactions=${metrics.reactionCount}, threads=${metrics.threadCount}`
            );
            return [
                {
                    channel: channelInfo.channel?.name,
                    ...metrics
                }
            ];
        } catch (error) {
            this.logger.error(
                `Error in getChannelEngagement: ${error.message}`,
                error.stack
            );
            throw new InternalServerErrorException(
                'Failed to get channel engagement'
            );
        }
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
        try {
            const client = await this.slackServices.getSlackClient(teamName);
            if (!client) {
                this.logger.warn(`No Slack client for user ${teamName}`);
                return [];
            }
            const history = await client.conversations.history({
                channel: channelId,
                limit: 100
            });
            const userEngagement = this.calculateUserEngagement(
                history.messages || []
            );
            this.logger.log(
                `Calculated engagement for ${Object.keys(userEngagement).length} users in channel ${channelId}`
            );
            return Object.entries(userEngagement)
                .map(([user, engagement]) => ({ user, engagement }))
                .sort((a, b) => b.engagement - a.engagement)
                .slice(0, 10);
        } catch (error) {
            this.logger.error(
                `Error in getTopEngagedUsers: ${error.message}`,
                error.stack
            );
            throw new InternalServerErrorException(
                'Failed to get top engaged users'
            );
        }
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
        try {
            const client = await this.slackServices.getSlackClient(teamName);
            if (!client) {
                this.logger.warn(`No Slack client for user ${teamName}`);
                return [];
            }
            const history = await client.conversations.history({
                channel: channelId,
                limit: 200
            });
            const bestTimes = this.calculateBestPostingTimes(
                history.messages || []
            );
            this.logger.log(
                `Calculated posting times for channel ${channelId}`
            );
            return bestTimes;
        } catch (error) {
            this.logger.error(
                `Error in getBestPostingTimes: ${error.message}`,
                error.stack
            );
            throw new InternalServerErrorException(
                'Failed to get best posting times'
            );
        }
    }
}
