import { Injectable } from '@nestjs/common';
import { createClient } from 'redis';

@Injectable()
export class RedisJobPublisher {
    private pub = createClient({
        url: process.env.REDIS_URL || 'redis://localhost:6379'
    });

    constructor() {
        this.pub.connect();
    }

    sendUpdate(
        userId: string,
        jobId: string,
        status: string,
        name: string,
        progress?: number,
        message?: string
    ) {
        const payload = {
            userId,
            jobId,
            status,
            name,
            progress,
            message
        };

        this.pub.publish('job_updates', JSON.stringify(payload));
    }
}
