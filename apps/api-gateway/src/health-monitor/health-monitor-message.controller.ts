// health-monitor-message.controller.ts
// This handles internal microservice communication
import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { HealthMonitorService } from './health-monitor.service';

@Controller()
export class HealthMonitorMessageController {
    constructor(private readonly healthMonitorService: HealthMonitorService) {
        console.log('🚀 HealthMonitorMessageController loaded');
    }

    @MessagePattern('get_system_health')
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
            services: allServices
        };
    }

    @MessagePattern('get_all_services_health')
    async getAllServicesHealth() {
        return await this.healthMonitorService.getAllServicesHealth();
    }

    @MessagePattern('get_service_health')
    async getServiceHealth(@Payload() data: { serviceName: string }) {
        return await this.healthMonitorService.getServiceHealth(
            data.serviceName
        );
    }

    @MessagePattern('get_service_downtime')
    async getServiceDowntime(
        @Payload() data: { serviceName: string; days?: number }
    ) {
        return await this.healthMonitorService.getHealthHistory(
            data.serviceName,
            data.days || 7
        );
    }

    @MessagePattern('trigger_health_check')
    async triggerHealthCheck(@Payload() data: { serviceName?: string }) {
        await this.healthMonitorService.triggerHealthCheck(data.serviceName);
        return { message: 'Health check triggered', timestamp: new Date() };
    }
}
