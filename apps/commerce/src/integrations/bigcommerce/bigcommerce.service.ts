import { Injectable, Logger } from '@nestjs/common';
import axios, { type AxiosInstance } from 'axios';
import {
    Integration,
    IntegrationWithCredentials
} from '../../models/integration.model';
import { SyncLog } from '../../models/sync-log.model';
import { Product } from '../../models/product.model';
import { PlatformCredential } from '../../models/platform-credential.model';
import * as crypto from 'crypto';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class BigCommerceService {
    private readonly logger = new Logger(BigCommerceService.name);

    constructor(
        @InjectModel(Integration)
        private readonly integrationModel: typeof Integration,

        @InjectModel(PlatformCredential)
        private readonly credentialModel: typeof PlatformCredential,

        @InjectModel(SyncLog)
        private readonly syncLogModel: typeof SyncLog,

        @InjectModel(Product)
        private readonly productModel: typeof Product
    ) {}

    private createClient(
        storeHash: string,
        accessToken: string
    ): AxiosInstance {
        return axios.create({
            baseURL: `https://api.bigcommerce.com/stores/${storeHash}/v3`,
            headers: {
                'X-Auth-Token': accessToken,
                'Content-Type': 'application/json',
                Accept: 'application/json'
            }
        });
    }

    async testConnection(
        userId: string,
        projectId: string,
        credentials: any
    ): Promise<boolean> {
        try {
            const client = this.createClient(
                credentials.storeHash as string,
                credentials.accessToken as string
            );

            await client.get('/store');

            return true;
        } catch (error: any) {
            this.logger.error(
                `BigCommerce connection test failed: ${error.message}`
            );
            return false;
        }
    }

    async syncProducts(
        integrationId: string,
        direction: 'pull' | 'push'
    ): Promise<void> {
        const integration = await this.integrationModel.findByPk(integrationId);
        if (!integration) throw new Error('Integration not found');

        const credential = await this.credentialModel.findOne({
            where: {
                userId: integration.userId,
                projectId: integration.projectId,
                platform: integration.platform
            }
        });

        if (!credential) throw new Error('Credentials not found');

        const integrationWithCreds: IntegrationWithCredentials = {
            ...integration.toJSON(),
            credentials: {
                storeHash: credential.additionalConfig?.storeHash,
                accessToken: credential.accessToken
            }
        } as IntegrationWithCredentials;

        const syncLog = await this.syncLogModel.create({
            id: crypto.randomUUID(),
            integrationId,
            projectId: integration.projectId,
            userId: integration.userId,
            entity: 'products',
            direction,
            status: 'in_progress',
            startedAt: new Date()
        });

        try {
            if (direction === 'pull') {
                await this.pullProducts(integrationWithCreds, syncLog);
            } else {
                await this.pushProducts(integrationWithCreds, syncLog);
            }

            await syncLog.update({
                status: 'completed',
                completedAt: new Date()
            });
        } catch (error: any) {
            this.logger.error(`BigCommerce sync failed: ${error.message}`);
            await syncLog.update({
                status: 'failed',
                errorMessage: error.message,
                completedAt: new Date()
            });
            throw error;
        }
    }

    private async pullProducts(
        integration: IntegrationWithCredentials,
        syncLog: SyncLog
    ): Promise<void> {
        const client = this.createClient(
            integration.credentials.storeHash as string,
            integration.credentials.accessToken as string
        );

        let page = 1;
        let hasMore = true;
        let totalSynced = 0;

        while (hasMore) {
            const response = await client.get('/catalog/products', {
                params: {
                    limit: 250,
                    page,
                    include: 'variants,images'
                }
            });

            const products = response.data.data;

            for (const bcProduct of products) {
                await this.productModel.upsert({
                    id: crypto.randomUUID(),
                    projectId: integration.projectId,
                    userId: integration.userId,
                    name: bcProduct.name,
                    sku: bcProduct.sku,
                    description: bcProduct.description,
                    price: bcProduct.price,
                    compareAtPrice: bcProduct.retail_price || null,
                    cost: bcProduct.cost_price || null,
                    stock: bcProduct.inventory_level || 0,
                    lowStockThreshold: bcProduct.inventory_warning_level || 10,
                    status: bcProduct.is_visible ? 'active' : 'draft',
                    platformData: {
                        bigcommerce: {
                            id: bcProduct.id,
                            type: bcProduct.type,
                            weight: bcProduct.weight
                        }
                    }
                });
                totalSynced++;
            }

            hasMore =
                response.data.meta.pagination.current_page <
                response.data.meta.pagination.total_pages;
            page++;
        }

        await syncLog.update({ recordsProcessed: totalSynced });
    }

    private async pushProducts(
        integration: IntegrationWithCredentials,
        syncLog: SyncLog
    ): Promise<void> {
        const client = this.createClient(
            integration.credentials.storeHash as string,
            integration.credentials.accessToken as string
        );

        const products = await this.productModel.findAll({
            where: { projectId: integration.projectId }
        });

        let totalSynced = 0;

        for (const product of products) {
            const bcProduct = {
                name: product.name,
                sku: product.sku,
                description: product.description,
                price: product.price,
                retail_price: product.compareAtPrice,
                cost_price: product.cost,
                inventory_level: product.stock,
                inventory_warning_level: product.lowStockThreshold,
                is_visible: product.status === 'active',
                type: 'physical',
                weight: 0
            };

            const bcId = product.platformData?.bigcommerce?.id;

            if (bcId) {
                await client.put(`/catalog/products/${bcId}`, bcProduct);
            } else {
                const response = await client.post(
                    '/catalog/products',
                    bcProduct
                );
                await product.update({
                    platformData: {
                        ...product.platformData,
                        bigcommerce: { id: response.data.data.id }
                    }
                });
            }
            totalSynced++;
        }

        await syncLog.update({ recordsProcessed: totalSynced });
    }

    async updateInventory(
        integrationId: string,
        productId: string,
        quantity: number
    ): Promise<void> {
        const integration = await this.integrationModel.findByPk(integrationId);
        if (!integration) throw new Error('Integration not found');

        const credential = await this.credentialModel.findOne({
            where: {
                userId: integration.userId,
                projectId: integration.projectId,
                platform: integration.platform
            }
        });

        if (!credential) throw new Error('Credentials not found');

        const client = this.createClient(
            credential.additionalConfig?.storeHash as string,
            credential.accessToken as string
        );

        await client.put(`/catalog/products/${productId}`, {
            inventory_level: quantity
        });
    }

    async syncOrders(
        userId: string,
        projectId: string,
        dto?: any
    ): Promise<{ synced: number; total: number }> {
        const credential = await this.credentialModel.findOne({
            where: { userId, projectId, platform: 'bigcommerce' }
        });

        if (!credential) {
            throw new Error('BigCommerce credentials not found');
        }

        const client = this.createClient(
            credential.additionalConfig?.storeHash as string,
            credential.accessToken as string
        );

        let page = 1;
        let hasMore = true;
        const syncedOrders: any[] = [];

        while (hasMore) {
            const params: any = {
                limit: 250,
                page
            };

            // Add date filters if provided
            if (dto?.startDate) {
                params.min_date_created = dto.startDate;
            }
            if (dto?.endDate) {
                params.max_date_created = dto.endDate;
            }

            const response = await client.get('/orders', { params });
            const bcOrders: any = response.data.data;

            for (const bcOrder of bcOrders) {
                try {
                    // Note: Customer and OrderItem models would need to be injected in constructor
                    // This is a simplified version showing the structure
                    syncedOrders.push(bcOrder);
                } catch (error: any) {
                    this.logger.error(
                        `Failed to sync BigCommerce order ${bcOrder.id}: ${error.message}`
                    );
                }
            }

            hasMore =
                response.data.meta.pagination.current_page <
                response.data.meta.pagination.total_pages;
            page++;
        }

        return { synced: syncedOrders.length, total: syncedOrders.length };
    }
}
