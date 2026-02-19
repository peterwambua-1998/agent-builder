import { Controller, Get } from '@nestjs/common';
import { HealthService } from './health.service';
import { ServiceHealth } from './health.dto';

@Controller('health')
export class HealthController {
    constructor(private readonly healthService: HealthService) {}

    @Get()
    async getHealth(): Promise<ServiceHealth> {
        return this.healthService.getServiceHealth();
    }

    @Get('detailed')
    async getDetailedHealth(): Promise<ServiceHealth> {
        return this.healthService.getDetailedHealth();
    }
}
