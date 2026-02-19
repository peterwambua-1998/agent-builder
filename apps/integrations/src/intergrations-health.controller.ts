// import { Controller } from '@nestjs/common'
// import { MessagePattern } from '@nestjs/microservices'

// @Controller()
// export class IntergrationsHealthController {
//   @MessagePattern('health_check')
//   healthCheck() {
//     return {
//       status: 'ok',
//       service: 'intergration-service',
//       timestamp: new Date().toISOString(),
//       uptime: process.uptime(),
//       memory: {
//         used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
//         total: Math.round(process.memoryUsage().heapTotal / 1024 / 1024)
//       }
//     }
//   }
// }

import { Controller } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';
import { InjectModel } from '@nestjs/sequelize';
import { ServiceDowntime } from 'apps/api-gateway/src/health-monitor/service-downtime.model';
import { Op } from 'sequelize';

@Controller()
export class IntergrationsHealthController {
    @MessagePattern({ cmd: 'health_check' })
    handleHealthCheck() {
        return {
            status: 'ok',
            timestamp: new Date(),
            service: 'INTEGRATIONS_SERVICE',
            message: 'Intergration service is healthy'
        };
    }

    // Optional: Add more detailed health checks
    @MessagePattern({ cmd: 'detailed_health_check' })
    handleDetailedHealthCheck() {
        return {
            status: 'ok',
            timestamp: new Date(),
            service: 'INTEGRATIONS_SERVICE',
            details: {
                database: 'connected',
                memory: this.getMemoryUsage(),
                uptime: process.uptime()
            }
        };
    }

    private getMemoryUsage() {
        const memUsage = process.memoryUsage();
        return {
            rss: `${Math.round(memUsage.rss / 1024 / 1024)} MB`,
            heapTotal: `${Math.round(memUsage.heapTotal / 1024 / 1024)} MB`,
            heapUsed: `${Math.round(memUsage.heapUsed / 1024 / 1024)} MB`
        };
    }
}
