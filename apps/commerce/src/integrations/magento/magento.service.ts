import { Injectable, Logger } from '@nestjs/common';
import axios, { type AxiosInstance } from 'axios';
import * as crypto from 'crypto';
import type { Sequelize } from 'sequelize-typescript';
import {
    Integration,
    mergeIntegrationWithCredentials,
    type IntegrationWithCredentials
} from '../../models/integration.model';
import { InjectModel } from '@nestjs/sequelize';
import { PlatformCredential } from '../../models/platform-credential.model';
import { SyncLog } from '../../models/sync-log.model';
import { Product } from '../../models/product.model';

@Injectable()
export class MagentoService {
    private readonly logger = new Logger(MagentoService.name);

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

    private createClient(storeUrl: string, accessToken: string): AxiosInstance {
        return axios.create({
            baseURL: `${storeUrl}/rest/V1`,
            headers: {
                Authorization: `Bearer ${accessToken}`,
                'Content-Type': 'application/json'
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
                credentials.storeUrl as string,
                credentials.accessToken as string
            );

            await client.get('/store/storeConfigs');

            return true;
        } catch (error: any) {
            this.logger.error(
                `Magento connection test failed: ${error.message}`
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

        const integrationWithCreds = mergeIntegrationWithCredentials(
            integration,
            credential
        );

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
            this.logger.error(`Magento sync failed: ${error.message}`);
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
        syncLog: any
    ): Promise<void> {
        const client = this.createClient(
            integration.credentials.storeUrl!,
            integration.credentials.accessToken!
        );

        let page = 1;
        let hasMore = true;
        let totalSynced = 0;

        while (hasMore) {
            const response = await client.get('/products', {
                params: {
                    'searchCriteria[pageSize]': 100,
                    'searchCriteria[currentPage]': page
                }
            });

            const products = response.data.items;

            for (const magentoProduct of products) {
                await this.productModel.upsert({
                    id: crypto.randomUUID(),
                    projectId: integration.projectId,
                    userId: integration.userId,
                    name: magentoProduct.name,
                    sku: magentoProduct.sku,
                    description:
                        magentoProduct.custom_attributes?.find(
                            (attr: any) => attr.attribute_code === 'description'
                        )?.value || '',
                    price: magentoProduct.price,
                    compareAtPrice:
                        magentoProduct.custom_attributes?.find(
                            (attr: any) =>
                                attr.attribute_code === 'special_price'
                        )?.value || null,
                    cost: null,
                    stock:
                        magentoProduct.extension_attributes?.stock_item?.qty ||
                        0,
                    lowStockThreshold:
                        magentoProduct.extension_attributes?.stock_item
                            ?.min_qty || 10,
                    status: magentoProduct.status === 1 ? 'active' : 'draft',
                    platformData: {
                        magento: {
                            id: magentoProduct.id,
                            type_id: magentoProduct.type_id,
                            attribute_set_id: magentoProduct.attribute_set_id
                        }
                    }
                });
                totalSynced++;
            }

            hasMore = products.length === 100;
            page++;
        }

        await syncLog.update({ recordsProcessed: totalSynced });
    }

    private async pushProducts(
        integration: IntegrationWithCredentials,
        syncLog: any
    ): Promise<void> {
        const client = this.createClient(
            integration.credentials.storeUrl!,
            integration.credentials.accessToken!
        );

        const products = await this.productModel.findAll({
            where: { projectId: integration.projectId }
        });

        let totalSynced = 0;

        for (const product of products) {
            const magentoProduct = {
                product: {
                    sku: product.sku,
                    name: product.name,
                    price: product.price,
                    status: product.status === 'active' ? 1 : 2,
                    visibility: 4,
                    type_id: 'simple',
                    attribute_set_id: 4,
                    custom_attributes: [
                        {
                            attribute_code: 'description',
                            value: product.description
                        }
                    ],
                    extension_attributes: {
                        stock_item: {
                            qty: product.stock,
                            is_in_stock: product.stock > 0
                        }
                    }
                }
            };

            const magentoId = product.platformData?.magento?.id;

            if (magentoId) {
                await client.put(`/products/${product.sku}`, magentoProduct);
            } else {
                const response = await client.post('/products', magentoProduct);
                await product.update({
                    platformData: {
                        ...product.platformData,
                        magento: { id: response.data.id }
                    }
                });
            }
            totalSynced++;
        }

        await syncLog.update({ recordsProcessed: totalSynced });
    }

    async updateInventory(
        integrationId: string,
        sku: string,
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
            credential.storeUrl,
            credential.accessToken
        );

        await client.put(`/products/${sku}/stockItems/1`, {
            stockItem: {
                qty: quantity,
                is_in_stock: quantity > 0
            }
        });
    }
}
