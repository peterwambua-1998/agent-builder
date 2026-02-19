import { ServiceStatus } from './health-check.model';

export class HealthCheckResponseDto {
    serviceName: string;
    status: ServiceStatus;
    timestamp: Date;
    downtimeDuration?: number;
    downSince?: Date | null;
    upSince?: Date | null;
    errorMessage?: string | null;
}

export class ServiceHealthDto {
    serviceName: string;
    isHealthy: boolean;
    lastChecked: Date;
    uptime: number;
    downtime: number;
    errorMessage?: string;
}
