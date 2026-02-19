export interface ServiceHealth {
    service: string;
    status: 'up' | 'down' | 'degraded';
    timestamp: string;
    responseTime: number;
    // error: string
    details?: {
        uptime: number;
        memory: {
            used: number;
            total: number;
            percentage: number;
        };
        cpu: {
            usage: number;
        };
        version?: string;
    };
}

export interface HealthCheckResponse {
    status: 'ok' | 'error';
    info: Record<string, any>;
    error: Record<string, any>;
    details: Record<string, any>;
}

export interface SystemHealthOverview {
    overallStatus: 'healthy' | 'degraded' | 'critical';
    services: ServiceHealth[];
    lastChecked: string;
    totalServices: number;
    healthyServices: number;
    downServices: number;
}
