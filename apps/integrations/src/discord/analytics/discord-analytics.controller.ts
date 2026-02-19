import { MessagePattern, Payload } from '@nestjs/microservices';
import { Controller, Logger } from '@nestjs/common';
import { DiscordAnalyticsService } from './discord-analytics.service';
import { AnalyticsRangeDto } from '../dto/analytics-event.dto';

@Controller()
export class DiscordAnalyticsController {
    private readonly logger = new Logger(DiscordAnalyticsController.name);

    constructor(private readonly analyticsService: DiscordAnalyticsService) {}

    @MessagePattern('discord.analytics.range')
    async handleAnalyticsRange(@Payload() dto: AnalyticsRangeDto) {
        this.logger.log(
            `📈 Fetching analytics for guild ${dto.guildId} from ${dto.from} to ${dto.to}`
        );
        return this.analyticsService.getAnalyticsRange(
            dto.guildId,
            dto.from,
            dto.to
        );
    }
}
