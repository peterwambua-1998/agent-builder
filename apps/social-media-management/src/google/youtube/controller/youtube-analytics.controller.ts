import { YoutubeAnalyticsService } from '../services';
import { Controller, Injectable, Logger, ValidationPipe } from '@nestjs/common';
import { MessagePattern, Payload, RpcException } from '@nestjs/microservices';
import { GetChannelAnalyticsDto } from '../dto/get-channel-analytics.dto';

@Controller()
@Injectable()
export class YoutubeAnalyticsController {
    private readonly logger = new Logger(YoutubeAnalyticsController.name);

    constructor(
        private readonly youtubeAnalyticsService: YoutubeAnalyticsService
    ) {}

    @MessagePattern('youtube.analytics.channel')
    async getChannelAnalytics(@Payload() data: GetChannelAnalyticsDto) {
        try {
            return await this.youtubeAnalyticsService.getChannelAnalytics(data);
        } catch (error) {
            this.logger.error(
                `Failed to fetch channel analytics: ${error.message}`,
                error.stack,
                YoutubeAnalyticsController.name
            );
            throw new RpcException({
                message: 'Failed to fetch channel analytics',
                details: error.message,
                code: 'INTERNAL_ERROR'
            });
        }
    }
}
