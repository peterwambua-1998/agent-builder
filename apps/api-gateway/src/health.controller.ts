import {
    Body,
    Controller,
    Get,
    Inject,
    Param,
    Post,
    Query
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import {
    ApiTags,
    ApiOperation,
    ApiResponse,
    ApiQuery,
    ApiParam
} from '@nestjs/swagger';
import { Observable, forkJoin, of } from 'rxjs';
import { map, catchError, timeout } from 'rxjs/operators';

interface ServiceClient {
    name: string;
    client: ClientProxy;
}

type ServiceSummarySuccess = {
    serviceName: string;
    status: 'success';
    summary: {
        totalIncidents?: number;
        resolvedIncidents?: number;
        criticalIncidents?: number;
        avgResolutionTime?: number;
    };
};

type ServiceSummaryError = {
    serviceName: string;
    status: 'error';
    error: string;
};

type ServiceSummary = ServiceSummarySuccess | ServiceSummaryError;

@ApiTags('Health Monitoring')
@Controller('health')
export class HealthController {
    constructor(
        @Inject('AUTH_SERVICE') private readonly authClient: ClientProxy,
        @Inject('USER_SERVICE') private readonly userClient: ClientProxy,
        @Inject('CRM_SERVICE') private readonly crmClient: ClientProxy,
        @Inject('CATALOG_SERVICE') private readonly catalogClient: ClientProxy,
        @Inject('KNOWLEDGE_BASE_SERVICE')
        private readonly knowledgeBaseClient: ClientProxy,
        @Inject('PROJECT_SERVICE') private readonly projectClient: ClientProxy,
        @Inject('INTEGRATIONS_SERVICE')
        private readonly integrationClient: ClientProxy,
        @Inject('ORDERS_SERVICE') private readonly ordersClient: ClientProxy,
        @Inject('INVENTORY_SERVICE')
        private readonly inventoryClient: ClientProxy,
        @Inject('PAYMENTS_SERVICE')
        private readonly paymentsClient: ClientProxy,
        @Inject('ADMIN_SERVICE') private readonly adminClient: ClientProxy,
        @Inject('WORKSHIFTS_SERVICE')
        private readonly workshiftsClient: ClientProxy,
        @Inject('POS_SERVICE') private readonly posClient: ClientProxy,
        @Inject('AGENT_CONFIG_SERVICE')
        private readonly agentsConfigClient: ClientProxy
    ) {}

    private buildHealthCheck(
        serviceName: string,
        client: ClientProxy,
        ms = 5000
    ) {
        return client.send('health_check', {}).pipe(
            map((response: any) => ({
                service: serviceName,
                status: 'up',
                details: response
            })),
            catchError((error) =>
                of({
                    service: serviceName,
                    status: 'down',
                    error: 'Service unavailable',
                    details: { message: error.message || 'Connection failed' }
                })
            ),
            timeout(ms)
        );
    }

    @Get('status')
    @ApiOperation({ summary: 'Get API gateway status' })
    @ApiResponse({ status: 200, description: 'Gateway is healthy' })
    getStatus() {
        return {
            status: 'OK',
            service: 'api-gateway',
            timestamp: new Date().toISOString(),
            uptime: process.uptime()
        };
    }

    @Get('system')
    @ApiOperation({ summary: 'Get overall system health' })
    @ApiResponse({ status: 200, description: 'System health status' })
    getSystemHealth(): Observable<any> {
        const services$ = forkJoin([
            this.buildHealthCheck('AUTH_SERVICE', this.authClient),
            this.buildHealthCheck('USER_SERVICE', this.userClient),
            this.buildHealthCheck('CRM_SERVICE', this.crmClient),
            this.buildHealthCheck('CATALOG_SERVICE', this.catalogClient),
            this.buildHealthCheck(
                'KNOWLEDGE_BASE_SERVICE',
                this.knowledgeBaseClient
            ),
            this.buildHealthCheck('PROJECT_SERVICE', this.projectClient),
            this.buildHealthCheck(
                'INTEGRATIONS_SERVICE',
                this.integrationClient
            ),
            this.buildHealthCheck('ORDERS_SERVICE', this.ordersClient),
            this.buildHealthCheck('INVENTORY_SERVICE', this.inventoryClient),
            this.buildHealthCheck('PAYMENTS_SERVICE', this.paymentsClient),
            this.buildHealthCheck('ADMIN_SERVICE', this.adminClient),
            this.buildHealthCheck('WORKSHIFTS_SERVICE', this.workshiftsClient),
            this.buildHealthCheck('POS_SERVICE', this.posClient),
            this.buildHealthCheck(
                'AGENT_CONFIG_SERVICE',
                this.agentsConfigClient
            )
        ]);

        return services$.pipe(
            map((services) => {
                const healthyServices = services.filter(
                    (s) => s.status === 'up'
                ).length;
                const totalServices = services.length;

                return {
                    overallStatus: services.every((s) => s.status === 'up')
                        ? 'healthy'
                        : 'degraded',
                    healthScore: `${healthyServices}/${totalServices}`,
                    services,
                    timestamp: new Date().toISOString(),
                    gateway: {
                        status: 'up',
                        uptime: process.uptime()
                    }
                };
            })
        );
    }

    @Get('detailed')
    @ApiOperation({ summary: 'Get detailed system health with metrics' })
    @ApiResponse({ status: 200, description: 'Detailed system health status' })
    getDetailedSystemHealth(): Observable<any> {
        const services$ = forkJoin([
            this.buildHealthCheck('AUTH_SERVICE', this.authClient, 10000),
            this.buildHealthCheck('USER_SERVICE', this.userClient, 10000),
            this.buildHealthCheck('CRM_SERVICE', this.crmClient, 10000),
            this.buildHealthCheck('CATALOG_SERVICE', this.catalogClient, 10000),
            this.buildHealthCheck(
                'KNOWLEDGE_BASE_SERVICE',
                this.knowledgeBaseClient,
                10000
            ),
            this.buildHealthCheck('PROJECT_SERVICE', this.projectClient, 10000),
            this.buildHealthCheck(
                'INTEGRATIONS_SERVICE',
                this.integrationClient,
                10000
            ),
            this.buildHealthCheck('ORDERS_SERVICE', this.ordersClient, 10000),
            this.buildHealthCheck(
                'INVENTORY_SERVICE',
                this.inventoryClient,
                10000
            ),
            this.buildHealthCheck(
                'PAYMENTS_SERVICE',
                this.paymentsClient,
                10000
            ),
            this.buildHealthCheck('ADMIN_SERVICE', this.adminClient, 10000),
            this.buildHealthCheck(
                'WORKSHIFTS_SERVICE',
                this.workshiftsClient,
                10000
            ),
            this.buildHealthCheck('POS_SERVICE', this.posClient, 10000),
            this.buildHealthCheck(
                'AGENT_CONFIG_SERVICE',
                this.agentsConfigClient,
                10000
            )
        ]);

        return services$.pipe(
            map((services) => {
                const healthyServices = services.filter(
                    (s) => s.status === 'up'
                ).length;
                const totalServices = services.length;

                return {
                    overallStatus: services.every((s) => s.status === 'up')
                        ? 'healthy'
                        : 'degraded',
                    healthScore: `${healthyServices}/${totalServices}`,
                    services,
                    timestamp: new Date().toISOString(),
                    gateway: {
                        status: 'up',
                        uptime: process.uptime(),
                        memory: {
                            used: Math.round(
                                process.memoryUsage().heapUsed / 1024 / 1024
                            ),
                            total: Math.round(
                                process.memoryUsage().heapTotal / 1024 / 1024
                            )
                        },
                        version: process.env.npm_package_version || '1.0.0'
                    }
                };
            })
        );
    }

    // Add this method to your HealthController class to get all service clients
    private getAllServiceClients(): ServiceClient[] {
        return [
            { name: 'AUTH_SERVICE', client: this.authClient },
            { name: 'USER_SERVICE', client: this.userClient },
            { name: 'CRM_SERVICE', client: this.crmClient },
            { name: 'CATALOG_SERVICE', client: this.catalogClient },
            {
                name: 'KNOWLEDGE_BASE_SERVICE',
                client: this.knowledgeBaseClient
            },
            { name: 'PROJECT_SERVICE', client: this.projectClient },
            { name: 'INTEGRATIONS_SERVICE', client: this.integrationClient },
            { name: 'ORDERS_SERVICE', client: this.ordersClient },
            { name: 'INVENTORY_SERVICE', client: this.inventoryClient },
            { name: 'PAYMENTS_SERVICE', client: this.paymentsClient },
            { name: 'ADMIN_SERVICE', client: this.adminClient },
            { name: 'WORKSHIFTS_SERVICE', client: this.workshiftsClient },
            { name: 'POS_SERVICE', client: this.posClient },
            { name: 'AGENT_CONFIG_SERVICE', client: this.agentsConfigClient }
        ];
    }

    @Get('downtime/ongoing')
    @ApiOperation({ summary: 'Get all ongoing incidents across all services' })
    @ApiResponse({
        status: 200,
        description: 'List of ongoing incidents from all services'
    })
    getOngoingIncidents(): Observable<any> {
        const services = this.getAllServiceClients();

        const incidents$ = services.map((service) =>
            service.client.send('get_ongoing_incidents', {}).pipe(
                map((incidents: any[]) => ({
                    serviceName: service.name,
                    incidents: incidents || [],
                    count: incidents?.length || 0
                })),
                catchError((error) =>
                    of({
                        serviceName: service.name,
                        incidents: [],
                        count: 0,
                        error: error.message || 'Failed to fetch incidents'
                    })
                ),
                timeout(5000)
            )
        );

        return forkJoin(incidents$).pipe(
            map((serviceIncidents) => {
                const allIncidents = serviceIncidents.flatMap((si) =>
                    si.incidents.map((incident: any) => ({
                        ...incident,
                        serviceName: si.serviceName
                    }))
                );

                return {
                    totalIncidents: allIncidents.length,
                    serviceBreakdown: serviceIncidents,
                    allIncidents,
                    timestamp: new Date().toISOString()
                };
            })
        );
    }

    @Get('downtime/history')
    @ApiOperation({ summary: 'Get downtime history for all services' })
    @ApiQuery({
        name: 'days',
        required: false,
        description: 'Number of days to look back',
        example: 7
    })
    @ApiResponse({
        status: 200,
        description: 'Downtime history for all services'
    })
    getDowntimeHistory(@Query('days') days: string = '7'): Observable<any> {
        const daysNumber = parseInt(days, 10) || 7;
        const services = this.getAllServiceClients();

        const history$ = services.map((service) =>
            service.client
                .send('get_downtime_history', { days: daysNumber })
                .pipe(
                    map((history: any) => ({
                        serviceName: service.name,
                        history: history || [],
                        status: 'success'
                    })),
                    catchError((error) =>
                        of({
                            serviceName: service.name,
                            history: [],
                            status: 'error',
                            error: error.message || 'Failed to fetch history'
                        })
                    ),
                    timeout(10000)
                )
        );

        return forkJoin(history$).pipe(
            map((serviceHistories) => ({
                period: `${daysNumber} days`,
                services: serviceHistories,
                totalServices: services.length,
                successfulQueries: serviceHistories.filter(
                    (sh) => sh.status === 'success'
                ).length,
                timestamp: new Date().toISOString()
            }))
        );
    }

    @Get('downtime/service/:serviceName')
    @ApiOperation({ summary: 'Get downtime history for a specific service' })
    @ApiParam({
        name: 'serviceName',
        description: 'Name of the service',
        example: 'AUTH_SERVICE'
    })
    @ApiQuery({
        name: 'days',
        required: false,
        description: 'Number of days to look back',
        example: 30
    })
    @ApiResponse({
        status: 200,
        description: 'Downtime history for the specified service'
    })
    getServiceDowntimeHistory(
        @Param('serviceName') serviceName: string,
        @Query('days') days: string = '30'
    ): Observable<any> {
        const daysNumber = parseInt(days, 10) || 30;
        const services = this.getAllServiceClients();
        const targetService = services.find((s) => s.name === serviceName);

        if (!targetService) {
            return of({
                error: 'Service not found',
                availableServices: services.map((s) => s.name),
                timestamp: new Date().toISOString()
            });
        }

        return targetService.client
            .send('get_service_downtime_history', {
                serviceName,
                days: daysNumber
            })
            .pipe(
                map((history) => ({
                    serviceName,
                    period: `${daysNumber} days`,
                    ...history,
                    timestamp: new Date().toISOString()
                })),
                catchError((error) =>
                    of({
                        serviceName,
                        error:
                            error.message || 'Failed to fetch service history',
                        timestamp: new Date().toISOString()
                    })
                ),
                timeout(10000)
            );
    }

    @Get('uptime/stats')
    @ApiOperation({ summary: 'Get system uptime statistics for all services' })
    @ApiQuery({
        name: 'days',
        required: false,
        description: 'Number of days to calculate stats for',
        example: 30
    })
    @ApiResponse({
        status: 200,
        description: 'System uptime statistics for all services'
    })
    getUptimeStats(@Query('days') days: string = '30'): Observable<any> {
        const daysNumber = parseInt(days, 10) || 30;
        const services = this.getAllServiceClients();

        const stats$ = services.map((service) =>
            service.client.send('get_uptime_stats', { days: daysNumber }).pipe(
                map((stats: any) => ({
                    serviceName: service.name,
                    ...stats,
                    status: 'success'
                })),
                catchError((error) =>
                    of({
                        serviceName: service.name,
                        status: 'error',
                        error: error.message || 'Failed to fetch uptime stats'
                    })
                ),
                timeout(10000)
            )
        );

        return forkJoin(stats$).pipe(
            map((serviceStats) => {
                const successfulStats = serviceStats.filter(
                    (ss) => ss.status === 'success'
                );
                const overallUptime =
                    successfulStats.length > 0
                        ? successfulStats.reduce(
                              (acc, stat) => acc + (stat.uptimePercentage || 0),
                              0
                          ) / successfulStats.length
                        : 0;

                return {
                    period: `${daysNumber} days`,
                    overallUptimePercentage:
                        Math.round(overallUptime * 100) / 100,
                    totalServices: services.length,
                    reportingServices: successfulStats.length,
                    serviceStats: serviceStats,
                    timestamp: new Date().toISOString()
                };
            })
        );
    }

    @Post('incident/:incidentId/acknowledge')
    @ApiOperation({
        summary: 'Acknowledge an incident across all relevant services'
    })
    @ApiParam({
        name: 'incidentId',
        description: 'ID of the incident to acknowledge'
    })
    @ApiResponse({
        status: 200,
        description: 'Incident acknowledged successfully across services'
    })
    acknowledgeIncident(
        @Param('incidentId') incidentId: string,
        @Body() body: { notes?: string; serviceName?: string }
    ): Observable<any> {
        const services = this.getAllServiceClients();

        // If serviceName is specified, acknowledge only for that service
        if (body.serviceName) {
            const targetService = services.find(
                (s) => s.name === body.serviceName
            );
            if (!targetService) {
                return of({
                    success: false,
                    error: 'Service not found',
                    availableServices: services.map((s) => s.name),
                    timestamp: new Date().toISOString()
                });
            }

            return targetService.client
                .send('acknowledge_incident', {
                    incidentId,
                    notes: body.notes
                })
                .pipe(
                    map((result) => ({
                        success: result,
                        incidentId,
                        serviceName: body.serviceName,
                        acknowledgedAt: new Date().toISOString()
                    })),
                    catchError((error) =>
                        of({
                            success: false,
                            incidentId,
                            serviceName: body.serviceName,
                            error:
                                error.message ||
                                'Failed to acknowledge incident',
                            timestamp: new Date().toISOString()
                        })
                    )
                );
        }

        // Otherwise, acknowledge across all services
        const acknowledgments$ = services.map((service) =>
            service.client
                .send('acknowledge_incident', {
                    incidentId,
                    notes: body.notes
                })
                .pipe(
                    map((result) => ({
                        serviceName: service.name,
                        success: result,
                        status: 'acknowledged'
                    })),
                    catchError((error) =>
                        of({
                            serviceName: service.name,
                            success: false,
                            status: 'error',
                            error: error.message || 'Failed to acknowledge'
                        })
                    ),
                    timeout(5000)
                )
        );

        return forkJoin(acknowledgments$).pipe(
            map((results) => {
                const successful = results.filter((r) => r.success).length;
                const total = results.length;

                return {
                    incidentId,
                    overallSuccess: successful > 0,
                    successfulAcknowledgments: successful,
                    totalServices: total,
                    results,
                    acknowledgedAt: new Date().toISOString()
                };
            })
        );
    }

    @Get('incidents/summary')
    @ApiOperation({
        summary: 'Get incidents summary dashboard data for all services'
    })
    @ApiQuery({
        name: 'days',
        required: false,
        description: 'Number of days for summary',
        example: 7
    })
    @ApiResponse({
        status: 200,
        description: 'Incidents summary data for all services'
    })
    getIncidentsSummary(@Query('days') days: string = '7'): Observable<any> {
        const daysNumber = parseInt(days, 10) || 7;
        const services = this.getAllServiceClients();

        const summaries$: Observable<ServiceSummary>[] = services.map(
            (service) =>
                service.client
                    .send('get_incidents_summary', { days: daysNumber })
                    .pipe(
                        map(
                            (data: any): ServiceSummary => ({
                                serviceName: service.name,
                                summary: data,
                                status: 'success'
                            })
                        ),
                        catchError(
                            (error): Observable<ServiceSummary> =>
                                of({
                                    serviceName: service.name,
                                    status: 'error',
                                    error:
                                        error.message ||
                                        'Failed to fetch summary'
                                })
                        ),
                        timeout(10000)
                    )
        );

        return forkJoin(summaries$).pipe(
            map((serviceSummaries: ServiceSummary[]) => {
                const successfulSummaries = serviceSummaries.filter(
                    (ss): ss is ServiceSummarySuccess => ss.status === 'success'
                );

                const aggregated = {
                    totalIncidents: 0,
                    resolvedIncidents: 0,
                    avgResolutionTime: 0,
                    criticalIncidents: 0,
                    servicesAffected: successfulSummaries.length
                };

                successfulSummaries.forEach((summary) => {
                    aggregated.totalIncidents +=
                        summary.summary.totalIncidents || 0;
                    aggregated.resolvedIncidents +=
                        summary.summary.resolvedIncidents || 0;
                    aggregated.criticalIncidents +=
                        summary.summary.criticalIncidents || 0;
                });

                const resolutionTimes = successfulSummaries
                    .map((s) => s.summary.avgResolutionTime)
                    .filter((time): time is number => time != null);

                aggregated.avgResolutionTime =
                    resolutionTimes.length > 0
                        ? resolutionTimes.reduce((acc, time) => acc + time, 0) /
                          resolutionTimes.length
                        : 0;

                return {
                    period: `${daysNumber} days`,
                    aggregatedSummary: aggregated,
                    serviceBreakdown: serviceSummaries,
                    totalServices: services.length,
                    reportingServices: successfulSummaries.length,
                    generatedAt: new Date().toISOString()
                };
            })
        );
    }
}
