import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { ClientProxy } from '@nestjs/microservices';
import { Cron, CronExpression } from '@nestjs/schedule';
import { HealthCheck, ServiceStatus } from './health-check.model';
import { ServiceHealthDto } from './health-check.dto';
import { firstValueFrom, timeout, catchError } from 'rxjs';
import { of } from 'rxjs';

@Injectable()
export class HealthMonitorService implements OnModuleInit {
    private readonly logger = new Logger(HealthMonitorService.name);
    private readonly serviceClients: Map<string, ClientProxy> = new Map();
    private readonly serviceStates: Map<
        string,
        {
            isUp: boolean;
            lastCheck: Date;
            downSince?: Date;
            upSince?: Date;
        }
    > = new Map();

    constructor(
        @InjectModel(HealthCheck)
        private readonly healthCheckModel: typeof HealthCheck
    ) {}

    async onModuleInit() {
        // Initialize service states
        await this.initializeServiceStates();
    }

    registerService(serviceName: string, client: ClientProxy) {
        this.serviceClients.set(serviceName, client);
        this.serviceStates.set(serviceName, {
            isUp: false,
            lastCheck: new Date(),
            upSince: new Date()
        });
        // this.logger.log(`Registered service: ${serviceName}`);
    }

    // Check health every 30 seconds
    @Cron(CronExpression.EVERY_30_SECONDS)
    async performHealthChecks() {
        // this.logger.debug('Performing health checks...');

        for (const [serviceName, client] of this.serviceClients.entries()) {
            await this.checkServiceHealth(serviceName, client);
        }
    }

    private async checkServiceHealth(serviceName: string, client: ClientProxy) {
        try {
            // Ensure state always exists
            let currentState = this.serviceStates.get(serviceName);

            if (!currentState) {
                currentState = {
                    isUp: false,
                    lastCheck: new Date(),
                    downSince: undefined,
                    upSince: undefined
                };
                this.serviceStates.set(serviceName, currentState);
            }

            const checkTime = new Date();

            // Send health check ping with timeout
            const healthResponse = await firstValueFrom(
                client.send({ cmd: 'health_check' }, {}).pipe(
                    timeout(5000), // 5 second timeout
                    catchError((error) => {
                        // this.logger.error(
                        //     `Health check failed for ${serviceName}:`,
                        //     error
                        // );
                        return of(null);
                    })
                )
            );

            const isHealthy = healthResponse !== null;

            // Check if status changed
            if (currentState.isUp !== isHealthy) {
                await this.handleStatusChange(
                    serviceName,
                    isHealthy,
                    checkTime,
                    currentState
                );
            }

            // Update current state
            currentState.lastCheck = checkTime;
            currentState.isUp = isHealthy;

            if (isHealthy && !currentState.upSince) {
                currentState.upSince = checkTime;
                currentState.downSince = undefined;
            }
        } catch (error: any) {
            this.logger.error(
                `Error checking health for ${serviceName}:`,
                error
            );
            await this.handleServiceDown(
                serviceName,
                new Date(),
                error.message
            );
        }
    }

    private async handleStatusChange(
        serviceName: string,
        isHealthy: boolean,
        checkTime: Date,
        currentState: any
    ) {
        if (isHealthy) {
            // Service came back up
            const downtimeDuration = currentState.downSince
                ? checkTime.getTime() - currentState.downSince.getTime()
                : 0;

            await this.healthCheckModel.create({
                serviceName,
                status: ServiceStatus.UP,
                timestamp: checkTime,
                downtimeDuration,
                upSince: checkTime,
                downSince: null
            } as any);

            currentState.upSince = checkTime;
            currentState.downSince = undefined;

            // this.logger.log(
            //     `🟢 Service ${serviceName} is back UP. Downtime: ${downtimeDuration}ms`
            // );
        } else {
            // Service went down
            await this.handleServiceDown(serviceName, checkTime);
        }
    }

    private async handleServiceDown(
        serviceName: string,
        checkTime: Date,
        errorMessage?: string
    ) {
        const currentState = this.serviceStates.get(serviceName);

        await this.healthCheckModel.create({
            serviceName,
            status: ServiceStatus.DOWN,
            timestamp: checkTime,
            downSince: checkTime,
            upSince: null,
            errorMessage
        } as any);

        if (currentState) {
            currentState.downSince = checkTime;
            currentState.upSince = undefined;
            currentState.isUp = false;
        }

        // this.logger.error(
        //     `🔴 Service ${serviceName} is DOWN at ${checkTime.toISOString()}`
        // );
    }

    async getServiceHealth(serviceName: string): Promise<ServiceHealthDto> {
        const state = this.serviceStates.get(serviceName);
        if (!state) {
            throw new Error(`Service ${serviceName} not registered`);
        }

        // Get recent health records
        const recentChecks = await this.healthCheckModel.findAll({
            where: { serviceName },
            order: [['timestamp', 'DESC']],
            limit: 100
        });

        const uptime = this.calculateUptime(recentChecks);
        const downtime = this.calculateDowntime(recentChecks);

        return {
            serviceName,
            isHealthy: state.isUp,
            lastChecked: state.lastCheck,
            uptime,
            downtime,
            errorMessage: recentChecks[0]?.errorMessage
        };
    }

    async getAllServicesHealth(): Promise<ServiceHealthDto[]> {
        const healthData: ServiceHealthDto[] = [];

        for (const serviceName of this.serviceClients.keys()) {
            const health = await this.getServiceHealth(serviceName);
            healthData.push(health);
        }

        return healthData;
    }

    async getHealthHistory(serviceName: string, days: number = 7) {
        const since = new Date();
        since.setDate(since.getDate() - days);

        return await this.healthCheckModel.findAll({
            where: {
                serviceName,
                timestamp: {
                    $gte: since
                }
            },
            order: [['timestamp', 'DESC']]
        });
    }

    private calculateUptime(checks: HealthCheck[]): number {
        if (checks.length === 0) return 0;

        const upChecks = checks.filter(
            (check) => check.status === ServiceStatus.UP
        );
        return (upChecks.length / checks.length) * 100;
    }

    private calculateDowntime(checks: HealthCheck[]): number {
        return checks
            .filter((check) => check.downtimeDuration)
            .reduce((total, check) => total + (check.downtimeDuration || 0), 0);
    }

    private async initializeServiceStates() {
        // Initialize states for all registered services
        for (const serviceName of this.serviceClients.keys()) {
            const lastCheck = await this.healthCheckModel.findOne({
                where: { serviceName },
                order: [['timestamp', 'DESC']]
            });

            this.serviceStates.set(serviceName, {
                isUp: lastCheck?.status === ServiceStatus.UP || false,
                lastCheck: lastCheck?.timestamp || new Date(),
                upSince:
                    lastCheck?.status === ServiceStatus.UP
                        ? lastCheck.upSince
                        : undefined,
                downSince:
                    lastCheck?.status === ServiceStatus.DOWN
                        ? lastCheck.downSince
                        : undefined
            });
        }
    }

    // Manual health check trigger
    async triggerHealthCheck(serviceName?: string) {
        if (serviceName) {
            const client = this.serviceClients.get(serviceName);
            if (client) {
                await this.checkServiceHealth(serviceName, client);
            }
        } else {
            await this.performHealthChecks();
        }
    }

    // NEW METHODS TO GET STORED DB DATA
    async getAllHealthRecords(limit: number = 100, offset: number = 0) {
        return await this.healthCheckModel.findAll({
            limit,
            offset,
            order: [['timestamp', 'DESC']],
            raw: true
        });
    }

    async getServiceHealthRecords(
        serviceName: string,
        limit: number = 100,
        offset: number = 0
    ) {
        return await this.healthCheckModel.findAll({
            where: { serviceName },
            limit,
            offset,
            order: [['timestamp', 'DESC']],
            raw: true
        });
    }

    async getServiceDownRecords(
        serviceName: string,
        limit: number = 100,
        offset: number = 0
    ) {
        return await this.healthCheckModel.findAll({
            where: {
                serviceName,
                status: ServiceStatus.DOWN
            },
            limit,
            offset,
            order: [['timestamp', 'DESC']],
            raw: true
        });
    }

    async getServiceDowntimeRecords(serviceName: string, days: number = 7) {
        const since = new Date();
        since.setDate(since.getDate() - days);

        return await this.healthCheckModel.findAll({
            where: {
                serviceName,
                status: ServiceStatus.DOWN,
                timestamp: {
                    $gte: since
                }
            },
            order: [['timestamp', 'DESC']],
            raw: true
        });
    }

    async getRawHealthData(
        limit: number = 50,
        orderBy: 'ASC' | 'DESC' = 'DESC'
    ) {
        return await this.healthCheckModel.findAll({
            limit,
            order: [['timestamp', orderBy]],
            raw: true
        });
    }

    async getServiceAnalytics(serviceName: string, days: number = 30) {
        const since = new Date();
        since.setDate(since.getDate() - days);

        const records = await this.healthCheckModel.findAll({
            where: {
                serviceName,
                timestamp: {
                    $gte: since
                }
            },
            order: [['timestamp', 'ASC']],
            raw: true
        });

        const totalRecords = records.length;
        const upRecords = records.filter(
            (r) => r.status === ServiceStatus.UP
        ).length;
        const downRecords = records.filter(
            (r) => r.status === ServiceStatus.DOWN
        ).length;
        const totalDowntime = records
            .filter((r) => r.downtimeDuration)
            .reduce((total, r) => total + (r.downtimeDuration || 0), 0);

        // Calculate average response time and incidents
        const incidents = records.filter(
            (r) => r.status === ServiceStatus.DOWN
        );
        const longestDowntime = Math.max(
            ...records.map((r) => r.downtimeDuration || 0)
        );

        return {
            serviceName,
            period: `${days} days`,
            totalChecks: totalRecords,
            uptime:
                totalRecords > 0
                    ? ((upRecords / totalRecords) * 100).toFixed(2) + '%'
                    : '0%',
            upRecords,
            downRecords,
            totalDowntimeMs: totalDowntime,
            totalDowntimeFormatted: this.formatDuration(totalDowntime),
            longestDowntimeMs: longestDowntime,
            longestDowntimeFormatted: this.formatDuration(longestDowntime),
            incidentCount: incidents.length,
            lastIncident:
                incidents.length > 0
                    ? incidents[incidents.length - 1].timestamp
                    : null,
            records
        };
    }

    private formatDuration(ms: number): string {
        if (ms < 1000) return `${ms}ms`;
        if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
        if (ms < 3600000) return `${(ms / 60000).toFixed(1)}m`;
        return `${(ms / 3600000).toFixed(1)}h`;
    }
}
