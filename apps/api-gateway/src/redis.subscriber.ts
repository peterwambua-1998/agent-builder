import { Injectable } from '@nestjs/common';
import { JobStatusGateway } from './job-status.gateway';
import { createClient } from 'redis';

@Injectable()
export class RedisJobSubscriber {
    private sub = createClient({
        url: process.env.REDIS_URL || 'redis://localhost:6379'
    });

    constructor(private gateway: JobStatusGateway) {
        this.init();
    }

    async init() {
        this.sub.on('error', (err) => {
            console.error('Redis Subscriber Error:', err);
        });

        await this.sub.connect();
        await this.sub.subscribe('job_updates', (message) => {
            const data = JSON.parse(message);

            this.gateway.sendUpdate(data.userId, data);
        });
        console.log('API Gateway subscribed to Redis job_updates');
    }
}
