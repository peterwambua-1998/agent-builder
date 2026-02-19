import { Injectable, OnModuleInit, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { HealthMonitorService } from './health-monitor.service';

@Injectable()
export class AppService implements OnModuleInit {
    constructor(
        @Inject('ADMIN_SERVICE') private readonly adminClient: ClientProxy,
        @Inject('AGENTS_SERVICE') private readonly agentsClient: ClientProxy,
        @Inject('AUTH_SERVICE') private readonly authClient: ClientProxy,
        @Inject('CATALOG_SERVICE') private readonly catalogClient: ClientProxy,
        @Inject('COMMERCE_SERVICE')
        private readonly commerceClient: ClientProxy,
        @Inject('CRM_SERVICE') private readonly crmClient: ClientProxy,
        @Inject('INTEGRATIONS_SERVICE')
        private readonly integrationsClient: ClientProxy,
        @Inject('INVENTORY_SERVICE')
        private readonly inventoryClient: ClientProxy,
        @Inject('KNOWLEDGE_BASE_SERVICE')
        private readonly knowledgeBaseClient: ClientProxy,
        @Inject('ORDERS_SERVICE') private readonly ordersClient: ClientProxy,
        @Inject('PAYMENTS_SERVICE')
        private readonly paymentsClient: ClientProxy,
        @Inject('POS_SERVICE') private readonly posClient: ClientProxy,
        @Inject('PROJECT_SERVICE') private readonly projectClient: ClientProxy,
        @Inject('SOCIAL_MEDIA_MGT_SERVICE')
        private readonly socialClient: ClientProxy,
        @Inject('TICKET_SERVICE') private readonly ticketClient: ClientProxy,
        @Inject('WORKSHIFTS_SERVICE')
        private readonly workshiftsClient: ClientProxy,
        private readonly healthMonitorService: HealthMonitorService
    ) {}

    async onModuleInit() {
        // Register all microservices with the health monitor first
        this.healthMonitorService.registerService(
            'AUTH_SERVICE',
            this.authClient
        );
        this.healthMonitorService.registerService(
            'CRM_SERVICE',
            this.crmClient
        );
        this.healthMonitorService.registerService(
            'CATALOG_SERVICE',
            this.catalogClient
        );
        this.healthMonitorService.registerService(
            'KNOWLEDGE_BASE_SERVICE',
            this.knowledgeBaseClient
        );
        this.healthMonitorService.registerService(
            'PROJECT_SERVICE',
            this.projectClient
        );
        this.healthMonitorService.registerService(
            'INTEGRATIONS_SERVICE',
            this.integrationsClient
        );
        this.healthMonitorService.registerService(
            'ORDERS_SERVICE',
            this.ordersClient
        );
        this.healthMonitorService.registerService(
            'INVENTORY_SERVICE',
            this.inventoryClient
        );
        this.healthMonitorService.registerService(
            'PAYMENTS_SERVICE',
            this.paymentsClient
        );
        this.healthMonitorService.registerService(
            'ADMIN_SERVICE',
            this.adminClient
        );
        this.healthMonitorService.registerService(
            'WORKSHIFTS_SERVICE',
            this.workshiftsClient
        );
        this.healthMonitorService.registerService(
            'POS_SERVICE',
            this.posClient
        );
        this.healthMonitorService.registerService(
            'AGENTS_SERVICE',
            this.agentsClient
        );
        this.healthMonitorService.registerService(
            'COMMERCE_SERVICE',
            this.commerceClient
        );
        this.healthMonitorService.registerService(
            'TICKET_SERVICE',
            this.ticketClient
        );
        this.healthMonitorService.registerService(
            'SOCIAL_MEDIA_MGT_SERVICE',
            this.socialClient
        );

        // Try to connect to services individually
        const services = [
            { name: 'AUTH_SERVICE', client: this.authClient, port: 3001 },
            // { name: 'USER_SERVICE', client: this.userClient, port: 3002 },
            { name: 'CRM_SERVICE', client: this.crmClient, port: 3003 },
            { name: 'CATALOG_SERVICE', client: this.catalogClient, port: 3004 },
            {
                name: 'KNOWLEDGE_BASE_SERVICE',
                client: this.knowledgeBaseClient,
                port: 3005
            },
            { name: 'PROJECT_SERVICE', client: this.projectClient, port: 3006 },
            {
                name: 'INTEGRATIONS_SERVICE',
                client: this.integrationsClient,
                port: 3008
            },
            { name: 'ORDERS_SERVICE', client: this.ordersClient, port: 3010 },
            {
                name: 'INVENTORY_SERVICE',
                client: this.inventoryClient,
                port: 3009
            },
            {
                name: 'PAYMENTS_SERVICE',
                client: this.paymentsClient,
                port: 3011
            },
            { name: 'ADMIN_SERVICE', client: this.adminClient, port: 3012 },
            {
                name: 'WORKSHIFTS_SERVICE',
                client: this.workshiftsClient,
                port: 3013
            },
            { name: 'POS_SERVICE', client: this.posClient, port: 3014 },
            { name: 'AGENTS_SERVICE', client: this.agentsClient, port: 3007 },
            {
                name: 'COMMERCE_SERVICE',
                client: this.commerceClient,
                port: 3016
            },
            { name: 'TICKET_SERVICE', client: this.ticketClient, port: 3017 },
            {
                name: 'SOCIAL_MEDIA_MGT_SERVICE',
                client: this.socialClient,
                port: 3018
            }
        ];

        let connectedCount = 0;
        let failedCount = 0;

        for (const service of services) {
            try {
                await service.client.connect();
                console.log(`${service.name} connected (port ${service.port})`);
                connectedCount++;
            } catch (error) {
                console.warn(
                    `⚠️ ${service.name} not available (port ${service.port}): ${error.message}`
                );
                failedCount++;
            }
        }

        console.log(`\n📊 Service Connection Summary:`);
        console.log(`✅ Connected: ${connectedCount}`);
        console.log(`⚠️ Unavailable: ${failedCount}`);
        console.log(`📋 Total: ${services.length}`);

        if (connectedCount > 0) {
            console.log('🚀 API Gateway started with available microservices');
        } else {
            console.log(
                '⚠️ API Gateway started but no microservices are available'
            );
        }
    }
}
