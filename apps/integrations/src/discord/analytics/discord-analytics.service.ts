import { Injectable, Logger } from '@nestjs/common';
import { Op } from 'sequelize';
import { InjectModel } from '@nestjs/sequelize';
import { DiscordAnalyticsModel } from './discord-analytics.model';

export interface AnalyticsEventDto {
    guildId: string;
    guildName: string;
    eventType: 'message' | 'join' | 'leave' | 'userCount';
    value?: number;
    date?: string;
}

@Injectable()
export class DiscordAnalyticsService {
    private readonly logger = new Logger(DiscordAnalyticsService.name);

    constructor(
        @InjectModel(DiscordAnalyticsModel)
        private readonly discordAnalyticsModel: typeof DiscordAnalyticsModel
    ) {}

    // Centralized event handlers map
    private readonly eventHandlers: Record<
        string,
        (record: any, value?: number) => Promise<void>
    > = {
        message: async (record, value) =>
            record.increment('messageCount', { by: value ?? 1 }),
        join: async (record, value) =>
            record.increment('joinCount', { by: value ?? 1 }),
        leave: async (record, value) =>
            record.increment('leaveCount', { by: value ?? 1 }),
        userCount: async (record, value) => {
            record.userCount = value ?? 0;
            await record.save();
        }
    };

    /**
     * Returns today's date in YYYY-MM-DD format.
     */
    private getToday(): string {
        return new Date().toISOString().slice(0, 10);
    }

    /**
     * Finds or creates a daily analytics record for a guild.
     * Ensures all events are tracked per day for charting and analysis.
     */
    async findOrCreateToday(guildId: string, guildName: string) {
        const today = this.getToday();
        const [record] = await this.discordAnalyticsModel.findOrCreate({
            where: { guildId, date: today },
            defaults: {
                guildName,
                messageCount: 0,
                joinCount: 0,
                leaveCount: 0
            }
        });
        if (record.guildName !== guildName) {
            record.guildName = guildName;
            await record.save();
        }
        return record;
    }

    /**
     * Saves a generic analytics event for a guild.
     * Easily extendable for new event types and batching.
     */
    async saveEvent(dto: AnalyticsEventDto) {
        const record = await this.findOrCreateToday(dto.guildId, dto.guildName);
        const handler = this.eventHandlers[dto.eventType];
        if (handler) {
            await handler(record, dto.value);
            this.logger.debug(
                `Saved event ${dto.eventType} for guild ${dto.guildId}`
            );
        } else {
            this.logger.warn(`Unknown analytics event type: ${dto.eventType}`);
        }
        return record;
    }

    /**
     * Gets analytics for a guild between two dates (for charts, reports, etc).
     */
    async getAnalyticsRange(guildId: string, from: string, to: string) {
        return this.discordAnalyticsModel.findAll({
            where: {
                guildId,
                date: { [Op.between]: [from, to] }
            },
            order: [['date', 'ASC']]
        });
    }

    // Legacy methods for compatibility (can be removed if not needed)
    async incrementMessageCount(guildId: string, guildName: string) {
        return this.saveEvent({ guildId, guildName, eventType: 'message' });
    }
    async incrementJoinCount(guildId: string, guildName: string) {
        return this.saveEvent({ guildId, guildName, eventType: 'join' });
    }
    async incrementLeaveCount(guildId: string, guildName: string) {
        return this.saveEvent({ guildId, guildName, eventType: 'leave' });
    }
    async updateUserCount(guildId: string, guildName: string, count: number) {
        return this.saveEvent({
            guildId,
            guildName,
            eventType: 'userCount',
            value: count
        });
    }
}
