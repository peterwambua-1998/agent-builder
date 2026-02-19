import { Module } from '@nestjs/common';
import { Redis } from 'ioredis';

@Module({
    providers: [
        {
            provide: 'REDIS_CLIENT',
            useFactory: () => {
                const client = new Redis(
                    process.env.REDIS_URL || 'redis://localhost:6379'
                );
                client.on('error', (err) => console.error('Redis error:', err));
                return client;
            }
        }
    ],
    exports: ['REDIS_CLIENT']
})
export class RedisModule {}
