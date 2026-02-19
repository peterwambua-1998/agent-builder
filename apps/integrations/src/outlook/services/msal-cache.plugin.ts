import Redis from 'ioredis';
import { ICachePlugin, TokenCacheContext } from '@azure/msal-node';

const redisClient = new Redis({
    host: process.env.REDIS_HOST || '127.0.0.1',
    port: Number(process.env.REDIS_PORT) || 6379,
    password: process.env.REDIS_PASSWORD || undefined
});

const redisKey = 'msal_cache';

export const redisCache: ICachePlugin = {
    beforeCacheAccess: async (cacheContext: TokenCacheContext) => {
        const cacheData = await redisClient.get(redisKey);
        if (cacheData) {
            cacheContext.tokenCache.deserialize(cacheData);
        }
    },
    afterCacheAccess: async (cacheContext: TokenCacheContext) => {
        if (cacheContext.cacheHasChanged) {
            await redisClient.set(
                redisKey,
                cacheContext.tokenCache.serialize()
            );
        }
    }
};
