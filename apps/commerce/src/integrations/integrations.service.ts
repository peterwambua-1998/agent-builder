import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Integration } from '../models/integration.model';
import { PlatformCredential } from '../models/platform-credential.model';

// Integration services
import { WooCommerceService } from './woocommerce/woocommerce.service';
import { ShopifyService } from './shopify/shopify.service';
import { MagentoService } from './magento/magento.service';
import { PrestaShopService } from './prestashop/prestashop.service';
import { BigCommerceService } from './bigcommerce/bigcommerce.service';
import { TikTokService } from './tiktok/tiktok.service';
import { FacebookService } from './facebook/facebook.service';
import { WhatsAppService } from './whatsapp/whatsapp.service';
import { OpenCartService } from './opencart/opencart.service';
import { WixService } from './wix/wix.service';
import { SquarespaceService } from './squarespace/squarespace.service';
import { SyncSchedulerService } from '../sync/sync-scheduler.service';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class IntegrationsService {
    constructor(
        @InjectModel(Integration)
        private readonly integrationModel: typeof Integration,

        @InjectModel(PlatformCredential)
        private readonly credentialModel: typeof PlatformCredential,

        private readonly woocommerceService: WooCommerceService,
        private readonly shopifyService: ShopifyService,
        private readonly magentoService: MagentoService,
        private readonly prestashopService: PrestaShopService,
        private readonly bigcommerceService: BigCommerceService,
        private readonly tiktokService: TikTokService,
        private readonly facebookService: FacebookService,
        private readonly whatsappService: WhatsAppService,
        private readonly opencartService: OpenCartService,
        private readonly wixService: WixService,
        private readonly squarespaceService: SquarespaceService,
        private readonly syncSchedulerService: SyncSchedulerService,
        private readonly eventEmitter: EventEmitter2
    ) {}

    async findAll(userId: string, projectId: string): Promise<Integration[]> {
        return this.integrationModel.findAll({
            where: { userId, projectId },
            include: [PlatformCredential],
            order: [['createdAt', 'DESC']]
        });
    }

    async create(
        userId: string,
        projectId: string,
        data: any
    ): Promise<Integration> {
        const { platform, name, credentials, syncSettings } = data;

        // Test connection first
        const isValid = await this.testConnection(
            userId,
            projectId,
            platform,
            credentials
        );
        if (!isValid) {
            throw new Error('Invalid credentials');
        }

        // Prepare credential data
        const credentialData: any = {
            userId,
            projectId,
            platform,
            storeUrl: credentials.storeUrl,
            apiKey: credentials.apiKey,
            apiSecret: credentials.apiSecret,
            accessToken: credentials.accessToken,
            refreshToken: credentials.refreshToken,
            isActive: true
        };

        // Add platform-specific configurations
        if (platform === 'bigcommerce' && credentials.storeHash) {
            credentialData.additionalConfig = {
                storeHash: credentials.storeHash
            };
        } else if (platform === 'facebook' && credentials.catalogId) {
            credentialData.additionalConfig = {
                catalogId: credentials.catalogId
            };
        } else if (platform === 'whatsapp') {
            credentialData.additionalConfig = {
                catalogId: credentials.catalogId,
                phoneNumberId: credentials.phoneNumberId
            };
        }

        // Create new credential for this integration
        const createdCredential = await this.credentialModel.create(credentialData);

        // Create new integration
        const integration = await this.integrationModel.create({
            userId,
            projectId,
            platform,
            credentialId: createdCredential.id, // Link to specific credential
            name: name || `${platform.charAt(0).toUpperCase() + platform.slice(1)} - ${credentials.storeUrl || 'Account'}`,
            storeUrl: credentials.storeUrl,
            status: 'connected',
            isActive: true,
            syncSettings
        });

        return integration;
    }

    async updateIntegration(
        userId: string,
        projectId: string,
        id: string,
        data: any
    ): Promise<Integration> {
        const integration = await this.integrationModel.findOne({
            where: { id, userId, projectId },
            include: [PlatformCredential]
        });

        if (!integration) {
            throw new NotFoundException('Integration not found');
        }

        // If credentials are being updated, update the associated credential
        if (data.credentials) {
            const { credentials } = data;
            
            // Test new credentials if provided
            if (credentials.apiKey || credentials.accessToken) {
                const isValid = await this.testConnection(
                    userId,
                    projectId,
                    integration.platform,
                    credentials
                );
                if (!isValid) {
                    throw new Error('Invalid credentials');
                }
            }

            // Update credential
            if (integration.credential) {
                const credentialUpdate: any = {
                    storeUrl: credentials.storeUrl,
                    apiKey: credentials.apiKey,
                    apiSecret: credentials.apiSecret,
                    accessToken: credentials.accessToken,
                    refreshToken: credentials.refreshToken
                };

                // Update platform-specific config
                if (integration.platform === 'bigcommerce' && credentials.storeHash) {
                    credentialUpdate.additionalConfig = {
                        storeHash: credentials.storeHash
                    };
                } else if (integration.platform === 'facebook' && credentials.catalogId) {
                    credentialUpdate.additionalConfig = {
                        catalogId: credentials.catalogId
                    };
                } else if (integration.platform === 'whatsapp') {
                    credentialUpdate.additionalConfig = {
                        catalogId: credentials.catalogId,
                        phoneNumberId: credentials.phoneNumberId
                    };
                }

                await integration.credential.update(credentialUpdate);
            }

            delete data.credentials; // Remove from integration update
        }

        await integration.update(data);

        if (data.syncSettings) {
            this.eventEmitter.emit('integration.updated', id);
        }

        return integration;
    }

    async testConnection(
        userId: string,
        projectId: string,
        platform: string,
        credentials: any
    ): Promise<boolean> {
        switch (platform) {
            case 'woocommerce':
                return this.woocommerceService.testConnection(
                    userId,
                    projectId,
                    credentials
                );
            case 'shopify':
                return this.shopifyService.testConnection(
                    userId,
                    projectId,
                    credentials
                );
            case 'magento':
                return this.magentoService.testConnection(
                    userId,
                    projectId,
                    credentials
                );
            case 'prestashop':
                return this.prestashopService.testConnection(
                    userId,
                    projectId,
                    credentials
                );
            case 'bigcommerce':
                return this.bigcommerceService.testConnection(
                    userId,
                    projectId,
                    credentials
                );
            case 'tiktok':
                return this.tiktokService.testConnection(
                    userId,
                    projectId,
                    credentials
                );
            case 'facebook':
                return this.facebookService.testConnection(
                    userId,
                    projectId,
                    credentials
                );
            case 'whatsapp':
                return this.whatsappService.testConnection(
                    userId,
                    projectId,
                    credentials
                );
            case 'opencart':
                return this.opencartService.testConnection(
                    userId,
                    projectId,
                    credentials
                );
            case 'wix':
                return this.wixService.testConnection(
                    userId,
                    projectId,
                    credentials
                );
            case 'squarespace':
                return this.squarespaceService.testConnection(
                    userId,
                    projectId,
                    credentials
                );
            default:
                return false;
        }
    }

    async delete(
        userId: string,
        projectId: string,
        id: string
    ): Promise<{ success: boolean }> {
        const integration = await this.integrationModel.findOne({
            where: { id, userId, projectId },
            include: [PlatformCredential]
        });

        if (integration) {
            // Delete the specific credential associated with this integration
            if (integration.credential) {
                await integration.credential.destroy();
            }
            
            await integration.destroy();
        }

        return { success: true };
    }
}