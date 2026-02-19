import { Inject, Injectable, Logger } from '@nestjs/common';
import { google } from 'googleapis';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { LRUCache } from 'lru-cache';

@Injectable()
export class GoogleAuthService {
    private readonly logger = new Logger(GoogleAuthService.name);
    constructor(
        @Inject('INTEGRATIONS_SERVICE')
        private readonly integrationClient: ClientProxy
    ) { }

    private cache = new LRUCache<string, any>({
        max: 100,
        ttl: 1000 * 40 * 60
    }); // 100 items, 40 minutes TTL

    async getAuthClientByUserEmail(userEmail: string, service: string) {
        const cacheKey = `${userEmail}:${service}`;
        const cached = this.cache.get(cacheKey);
        if (cached) {
            return cached;
        }
        try {
            const savedAuth = await firstValueFrom(
                this.integrationClient.send(
                    'integrations.google.getAuthClientByUserEmail',
                    { userEmail, service }
                )
            );
            const oAuth2Client = new google.auth.OAuth2(
                savedAuth._clientId,
                savedAuth._clientSecret,
                savedAuth.redirectUri
            );
            oAuth2Client.setCredentials(savedAuth.credentials);
            this.cache.set(cacheKey, oAuth2Client);
            return oAuth2Client;
        } catch (error: any) {
            this.logger.error(
                `Error getting auth client for userId=${userEmail}, service=${service}: ${error?.message || error}`
            );
            throw error;
        }
    }

    async getYoutubeClientByUserEmail(userEmail: string) {
        const oAuth2Client = await this.getAuthClientByUserEmail(
            userEmail,
            'youtube'
        );
        return google.youtube({ version: 'v3', auth: oAuth2Client });
    }

    async getGmailClientByUserEmail(userEmail: string) {
        const oAuth2Client = await this.getAuthClientByUserEmail(
            userEmail,
            'gmail'
        );
        return google.gmail({ version: 'v1', auth: oAuth2Client });
    }
}
