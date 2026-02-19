import { Inject, Injectable, Logger } from '@nestjs/common';
import { google } from 'googleapis';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { LRUCache } from 'lru-cache';

@Injectable()
export class OutlookAuthService {
    private readonly logger = new Logger(OutlookAuthService.name);
    constructor(
        @Inject('INTEGRATIONS_SERVICE')
        private readonly integrationClient: ClientProxy
    ) {}

    private cache = new LRUCache<string, any>({
        max: 100,
        ttl: 1000 * 40 * 60
    }); // 100 items, 40 minutes TTL

    async getOutlookAuthClientByUserEmail(userEmail: string) {
        const cacheKey = `${userEmail}_outlook`;
        const cached = this.cache.get(cacheKey);
        if (cached) {
            return cached;
        }
        try {
            const savedAuth = await firstValueFrom(
                this.integrationClient.send('outlook.getGraphclient', {
                    userEmail
                })
            );
            console.log({ savedAuth });

            this.cache.set(cacheKey, savedAuth);
            return savedAuth;
        } catch (error: any) {
            this.logger.error(
                `Error getting auth client for userEmail=${userEmail}}: ${error?.message || error}`
            );
            throw error;
        }
    }
}
