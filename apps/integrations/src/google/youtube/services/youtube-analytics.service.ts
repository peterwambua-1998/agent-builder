import { Injectable, Logger } from '@nestjs/common';
import { google, youtubeAnalytics_v2 } from 'googleapis';
import { GoogleAuthNdAuthZ } from '../../auth/google-auth.service';
import { GoogleServices } from '../../google.services';
import { GetChannelAnalyticsDto } from '../dto/get-channel-analytics.dto';

/**
 * YoutubeAnalyticsService
 *
 * This service encapsulates all logic for interacting with the YouTube Analytics API.
 * It handles authentication, query building, and data retrieval for channel analytics.
 *
 * Why:
 * - Centralizes analytics logic for maintainability and testability
 * - Ensures proper authentication and error handling
 * - Makes it easy to extend with more analytics endpoints (video, audience, etc.)
 */
@Injectable()
export class YoutubeAnalyticsService {
    private readonly logger = new Logger(YoutubeAnalyticsService.name);
    private readonly slug = 'youtube';

    constructor(
        private googleAuthService: GoogleAuthNdAuthZ,
        private googleServices: GoogleServices
    ) {}

    /**
     * Returns an authenticated YouTube Analytics client for the given user.
     * Handles token lookup and OAuth client creation.
     */
    async getYoutubeAnalyticClient(
        userEmail: string
    ): Promise<youtubeAnalytics_v2.Youtubeanalytics> {
        const token = await this.googleServices.findGoogleUser(
            userEmail,
            this.slug
        );
        const authClient = await this.googleAuthService.getAuthenticatedClient(
            token,
            this.slug
        );
        return google.youtubeAnalytics({ version: 'v2', auth: authClient });
    }

    /**
     * Builds a YouTube Analytics API query from the provided DTO.
     * Centralizes query construction for maintainability and logging.
     */
    private buildAnalyticsQuery(
        dto: GetChannelAnalyticsDto
    ): youtubeAnalytics_v2.Params$Resource$Reports$Query {
        const query: youtubeAnalytics_v2.Params$Resource$Reports$Query = {
            ids: 'channel==MINE',
            startDate: dto.startDate,
            endDate: dto.endDate,
            metrics: dto.metrics
        };
        if (dto.dimensions) query.dimensions = dto.dimensions;
        if (dto.filters) query.filters = dto.filters;
        this.logger.log(`Built analytics query `);
        return query;
    }

    /**
     * Fetches channel analytics data from the YouTube Analytics API.
     * Accepts a validated DTO, builds the query, and returns the API response.
     * Handles errors and logs important events.
     */
    async getChannelAnalytics(dto: GetChannelAnalyticsDto) {
        try {
            const analytics = await this.getYoutubeAnalyticClient(
                dto.userEmail
            );
            const query = this.buildAnalyticsQuery(dto);
            const response = await analytics.reports.query(query);
            this.logger.log(
                `Fetched channel analytics for userId=${dto.userEmail}`
            );
            return response.data;
        } catch (error: any) {
            this.logger.error(
                `Error fetching channel analytics for userId=${dto.userEmail}: ${error?.message || error}`
            );
            throw new Error(
                'Failed to fetch channel analytics: ' +
                    (error?.message || error)
            );
        }
    }

    // Add more methods for video analytics, audience, etc. using similar patterns
}
