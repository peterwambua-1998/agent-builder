// Updated sync-scheduler.service.ts
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Cron, CronExpression } from '@nestjs/schedule';
import { OnEvent } from '@nestjs/event-emitter';
import { Integration } from '../models/integration.model';
import { PlatformCredential } from '../models/platform-credential.model';
import { ShopifyService } from '../integrations/shopify/shopify.service';
import { WooCommerceService } from '../integrations/woocommerce/woocommerce.service';
import { Op } from 'sequelize';

@Injectable()
export class SyncSchedulerService implements OnModuleInit {
    private readonly logger = new Logger(SyncSchedulerService.name);
    private syncTimers = new Map<string, NodeJS.Timeout>();

    constructor(
        @InjectModel(Integration)
        private readonly integrationModel: typeof Integration,

        private readonly shopifyService: ShopifyService,
        private readonly woocommerceService: WooCommerceService
        // private readonly magentoService: MagentoService,
        // private readonly prestashopService: PrestaShopService,
        // private readonly bigcommerceService: BigCommerceService,
        // private readonly tiktokService: TikTokService,
        // private readonly facebookService: FacebookService,
        // private readonly whatsappService: WhatsAppService,
        // private readonly opencartService: OpenCartService,
        // private readonly wixService: WixService,
        // private readonly squarespaceService: SquarespaceService,
    ) {}

    async onModuleInit() {
        await this.initializeAllSyncs();
    }

    @Cron(CronExpression.EVERY_MINUTE)
    async checkForNewIntegrations() {
        const integrations = await this.integrationModel.findAll({
            where: { isActive: true },
            include: [PlatformCredential]
        });

        for (const integration of integrations) {
            if (!this.syncTimers.has(integration.id)) {
                this.scheduleSyncForIntegration(integration);
            }
        }
    }

    @OnEvent('integration.created')
    async handleIntegrationCreated(integrationId: string) {
        const integration = await this.integrationModel.findByPk(
            integrationId,
            {
                include: [PlatformCredential]
            }
        );
        if (integration && integration.isActive) {
            this.scheduleSyncForIntegration(integration);
        }
    }

    @OnEvent('integration.updated')
    async handleIntegrationUpdated(integrationId: string) {
        await this.restartSyncForIntegration(integrationId);
    }

    @OnEvent('integration.deleted')
    handleIntegrationDeleted(integrationId: string) {
        this.stopSyncForIntegration(integrationId);
    }

    private async initializeAllSyncs() {
        const integrations = await this.integrationModel.findAll({
            where: { isActive: true },
            include: [PlatformCredential]
        });

        for (const integration of integrations) {
            this.scheduleSyncForIntegration(integration);
        }
    }

    scheduleSyncForIntegration(integration: Integration) {
        const syncSettings = integration.syncSettings;
        if (!syncSettings?.frequency || !syncSettings?.entities?.length) {
            return;
        }

        const intervalMs = this.parseFrequency(syncSettings.frequency);
        if (!intervalMs) {
            this.logger.warn(
                `Invalid frequency for integration ${integration.id}: ${syncSettings.frequency}`
            );
            return;
        }

        if (this.syncTimers.has(integration.id)) {
            clearInterval(this.syncTimers.get(integration.id)!);
        }

        const timer = setInterval(async () => {
            await this.executeSyncForIntegration(integration);
        }, intervalMs);

        this.syncTimers.set(integration.id, timer);
        this.logger.log(
            `Scheduled sync for ${integration.platform} (${integration.id}) every ${syncSettings.frequency}`
        );
    }

    private parseFrequency(frequency: string): number | null {
        const match = frequency.match(/^(\d+)(min|hour|day)$/);
        if (!match) return null;

        const [, value, unit] = match;
        const num = parseInt(value, 10);

        switch (unit) {
            case 'min':
                return num * 60 * 1000;
            case 'hour':
                return num * 60 * 60 * 1000;
            case 'day':
                return num * 24 * 60 * 60 * 1000;
            default:
                return null;
        }
    }

    private async executeSyncForIntegration(integration: Integration) {
        const syncSettings = integration.syncSettings;
        const entities = syncSettings?.entities || [];

        this.logger.log(
            `Starting sync for ${integration.platform} (${integration.id})`
        );

        const service = this.getServiceForPlatform(integration.platform);
        if (!service) {
            this.logger.error(
                `No service found for platform: ${integration.platform}`
            );
            return;
        }

        for (const entity of entities) {
            try {
                switch (entity.toLowerCase()) {
                    case 'products':
                        if (service.syncProducts) {
                            await service.syncProducts(
                                integration.userId,
                                integration.projectId
                            );
                            this.logger.log(
                                `Synced products for ${integration.platform}`
                            );
                        }
                        break;

                    case 'orders':
                        if (service.syncOrders) {
                            await service.syncOrders(
                                integration.userId,
                                integration.projectId
                            );
                            this.logger.log(
                                `Synced orders for ${integration.platform}`
                            );
                        }
                        break;

                    case 'inventory':
                        if (service.syncInventory) {
                            await service.syncInventory(
                                integration.userId,
                                integration.projectId
                            );
                            this.logger.log(
                                `Synced inventory for ${integration.platform}`
                            );
                        }
                        break;

                    case 'customers':
                        if (service.syncCustomers) {
                            await service.syncCustomers(
                                integration.userId,
                                integration.projectId
                            );
                            this.logger.log(
                                `Synced customers for ${integration.platform}`
                            );
                        }
                        break;

                    case 'categories':
                        if (service.syncCategories) {
                            await service.syncCategories(
                                integration.userId,
                                integration.projectId
                            );
                            this.logger.log(
                                `Synced categories for ${integration.platform}`
                            );
                        }
                        break;

                    case 'abandonedcarts':
                    case 'abandonedcart':
                    case 'abandoned carts':
                    case 'abandoned_carts':
                        if (service.syncAbandonedCarts) {
                            await service.syncAbandonedCarts(
                                integration.userId,
                                integration.projectId
                            );
                            this.logger.log(
                                `Synced abandoned carts for ${integration.platform}`
                            );
                        }
                        break;   

                            default:
                                this.logger.warn(`Unknown entity type: ${entity}`);
                        }
            } catch (error) {
                this.logger.error(
                    `Failed to sync ${entity} for ${integration.platform}: ${error.message}`
                );
            }
        }

        await integration.update({ lastSync: new Date() });
    }

    getSyncStatus(integrationId: string): any {
        const isActive = this.syncTimers.has(integrationId);
        return {
            integrationId,
            isScheduled: isActive,
            message: isActive
                ? 'Sync is active and scheduled'
                : 'Sync is not scheduled'
        };
    }

    async triggerManualSync(
        userId: string,
        projectId: string,
        integrationId: string
    ): Promise<any> {
        const integration = await this.integrationModel.findOne({
            where: {
                userId,
                projectId,
                [Op.or]: [
                    { id: integrationId }, // if UUID
                    { platform: integrationId } // if platform string
                ]
            },
            include: [PlatformCredential]
        });

        if (!integration) {
            throw new Error('Integration not found');
        }

        this.logger.log(
            `Manual sync triggered for integration ${integrationId}`
        );
        await this.executeSyncForIntegration(integration);

        return {
            success: true,
            message: 'Manual sync completed',
            lastSync: integration.lastSync
        };
    }

    private getServiceForPlatform(platform: string): any {
        switch (platform) {
            case 'shopify':
                return this.shopifyService;
            case 'woocommerce':
                return this.woocommerceService;
            //   case "magento":
            //     return this.magentoService
            //   case "prestashop":
            //     return this.prestashopService
            //   case "bigcommerce":
            //     return this.bigcommerceService
            //   case "tiktok":
            //     return this.tiktokService
            //   case "facebook":
            //     return this.facebookService
            //   case "whatsapp":
            //     return this.whatsappService
            //   case "opencart":
            //     return this.opencartService
            //   case "wix":
            //     return this.wixService
            //   case "squarespace":
            //     return this.squarespaceService
            default:
                return null;
        }
    }

    stopSyncForIntegration(integrationId: string) {
        if (this.syncTimers.has(integrationId)) {
            clearInterval(this.syncTimers.get(integrationId)!);
            this.syncTimers.delete(integrationId);
            this.logger.log(`Stopped sync for integration ${integrationId}`);
        }
    }

    async restartSyncForIntegration(integrationId: string) {
        const integration = await this.integrationModel.findByPk(
            integrationId,
            {
                include: [PlatformCredential]
            }
        );

        if (integration && integration.isActive) {
            this.stopSyncForIntegration(integrationId);
            this.scheduleSyncForIntegration(integration);
        }
    }
}
