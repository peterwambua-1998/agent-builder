// health-monitor-http.controller.ts
// This handles external HTTP API requests
import { Controller, Get, Param, Query, Post } from '@nestjs/common';
import { HealthMonitorService } from '../health-monitor/health-monitor.service';

// ServiceHealthDto interface (used in controller)
interface ServiceHealthDto {
    serviceName: string;
    isHealthy: boolean;
    lastChecked: Date;
    uptime: number;
    downtime: number;
    errorMessage?: string;
}

@Controller('health')
export class HealthMonitorHttpController {
    constructor(private readonly healthMonitorService: HealthMonitorService) {
        console.log('🚀 HealthMonitorHttpController loaded');
    }

    @Get()
    async getAllServicesHealth(): Promise<ServiceHealthDto[]> {
        return await this.healthMonitorService.getAllServicesHealth();
    }

    @Get('system')
    async getSystemHealth() {
        const allServices =
            await this.healthMonitorService.getAllServicesHealth();
        const totalServices = allServices.length;
        const healthyServices = allServices.filter(
            (service) => service.isHealthy
        ).length;

        return {
            status: healthyServices === totalServices ? 'healthy' : 'unhealthy',
            totalServices,
            healthyServices,
            unhealthyServices: totalServices - healthyServices,
            timestamp: new Date(),
            uptime: process.uptime(),
            services: allServices
        };
    }

    // NEW ENDPOINTS TO GET STORED DB DATA
    @Get('records')
    async getAllHealthRecords(
        @Query('limit') limit: number = 100,
        @Query('offset') offset: number = 0
    ) {
        return await this.healthMonitorService.getAllHealthRecords(
            limit,
            offset
        );
    }

    @Get('records/:serviceName')
    async getServiceHealthRecords(
        @Param('serviceName') serviceName: string,
        @Query('limit') limit: number = 100,
        @Query('offset') offset: number = 0
    ) {
        return await this.healthMonitorService.getServiceHealthRecords(
            serviceName,
            limit,
            offset
        );
    }

    @Get('records/:serviceName/down')
    async getServiceDownRecords(
        @Param('serviceName') serviceName: string,
        @Query('limit') limit: number = 100,
        @Query('offset') offset: number = 0
    ) {
        return await this.healthMonitorService.getServiceDownRecords(
            serviceName,
            limit,
            offset
        );
    }

    @Get('records/:serviceName/downtime')
    async getServiceDowntimeRecords(
        @Param('serviceName') serviceName: string,
        @Query('days') days: number = 7
    ) {
        return await this.healthMonitorService.getServiceDowntimeRecords(
            serviceName,
            days
        );
    }

    @Get('records/raw/all')
    async getRawHealthData(
        @Query('limit') limit: number = 50,
        @Query('orderBy') orderBy: 'ASC' | 'DESC' = 'DESC'
    ) {
        return await this.healthMonitorService.getRawHealthData(limit, orderBy);
    }

    @Get('analytics/:serviceName')
    async getServiceAnalytics(
        @Param('serviceName') serviceName: string,
        @Query('days') days: number = 30
    ) {
        return await this.healthMonitorService.getServiceAnalytics(
            serviceName,
            days
        );
    }

    @Get(':serviceName')
    async getServiceHealth(
        @Param('serviceName') serviceName: string
    ): Promise<ServiceHealthDto> {
        return await this.healthMonitorService.getServiceHealth(serviceName);
    }

    @Get(':serviceName/history')
    async getHealthHistory(
        @Param('serviceName') serviceName: string,
        @Query('days') days: number = 7
    ) {
        return await this.healthMonitorService.getHealthHistory(
            serviceName,
            days
        );
    }

    @Post('check')
    async triggerHealthCheck(@Query('service') serviceName?: string) {
        await this.healthMonitorService.triggerHealthCheck(serviceName);
        return { message: 'Health check triggered' };
    }

    @Get('status/summary')
    async getHealthSummary() {
        const services = await this.healthMonitorService.getAllServicesHealth();
        return {
            timestamp: new Date(),
            summary: services.map((service) => ({
                name: service.serviceName,
                status: service.isHealthy ? 'UP' : 'DOWN',
                uptime: `${service.uptime.toFixed(2)}%`
            }))
        };
    }
}
