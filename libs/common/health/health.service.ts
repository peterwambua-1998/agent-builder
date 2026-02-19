import { Injectable } from '@nestjs/common';
import type { ServiceHealth } from './health.dto';
import * as os from 'os';
import * as process from 'process';

// Type definitions for better type safety
interface ProcessEnv {
    SERVICE_NAME?: string;
    npm_package_version?: string;
    [key: string]: string | undefined;
}

interface MemoryUsage {
    heapUsed: number;
    heapTotal: number;
    rss: number;
    arrayBuffers: number;
}

@Injectable()
export class HealthService {
    private readonly startTime = Date.now();

    async getServiceHealth(): Promise<ServiceHealth> {
        const env = process.env as ProcessEnv;
        return {
            service: env.SERVICE_NAME ?? 'unknown-service',
            status: 'up',
            timestamp: new Date().toISOString(),
            responseTime: 0
        };
    }

    async getDetailedHealth(): Promise<ServiceHealth> {
        const now = Date.now();
        const uptime = now - this.startTime;
        const memUsage: MemoryUsage = process.memoryUsage();
        const totalMem = os.totalmem();
        const freeMem = os.freemem();
        const usedMem = totalMem - freeMem;
        const env = process.env as ProcessEnv;

        // Calculate CPU usage more safely
        const loadAvg = os.loadavg();
        const cpuUsage =
            loadAvg.length > 0 ? Math.round(loadAvg[0] * 100) / 100 : 0;

        return {
            service: env.SERVICE_NAME ?? 'unknown-service',
            status: 'up',
            timestamp: new Date().toISOString(),
            responseTime: 0,
            details: {
                uptime,
                memory: {
                    used: Math.round(memUsage.heapUsed / 1024 / 1024), // MB
                    total: Math.round(memUsage.heapTotal / 1024 / 1024), // MB
                    percentage: Math.round((usedMem / totalMem) * 100)
                },
                cpu: {
                    usage: cpuUsage
                },
                version: env.npm_package_version ?? '1.0.0'
            }
        };
    }

    // Helper method to safely get environment variables
    private getEnvVar(key: string, defaultValue: string): string {
        const env = process.env as ProcessEnv;
        return env[key] ?? defaultValue;
    }

    // Alternative implementation using the helper method
    async getDetailedHealthAlt(): Promise<ServiceHealth> {
        const now = Date.now();
        const uptime = now - this.startTime;
        const memUsage: MemoryUsage = process.memoryUsage();
        const totalMem = os.totalmem();
        const freeMem = os.freemem();
        const usedMem = totalMem - freeMem;

        // Safe CPU usage calculation
        const loadAvg = os.loadavg();
        const cpuUsage =
            loadAvg.length > 0 ? Math.round(loadAvg[0] * 100) / 100 : 0;

        return {
            service: this.getEnvVar('SERVICE_NAME', 'unknown-service'),
            status: 'up',
            timestamp: new Date().toISOString(),
            responseTime: 0,
            details: {
                uptime,
                memory: {
                    used: Math.round(memUsage.heapUsed / 1024 / 1024),
                    total: Math.round(memUsage.heapTotal / 1024 / 1024),
                    percentage: Math.round((usedMem / totalMem) * 100)
                },
                cpu: {
                    usage: cpuUsage
                },
                version: this.getEnvVar('npm_package_version', '1.0.0')
            }
        };
    }
}
