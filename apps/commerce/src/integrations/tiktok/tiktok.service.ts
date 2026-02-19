import { Injectable, Logger } from '@nestjs/common';
import axios, { type AxiosInstance } from 'axios';
import { Integration } from '../../models/integration.model';
import { InjectModel } from '@nestjs/sequelize';
import { SyncLog } from '../../models/sync-log.model';
import { Product } from '../../models/product.model';
import { PlatformCredential } from '../../models/platform-credential.model';
import {
    mergeIntegrationWithCredentials,
    type IntegrationWithCredentials
} from '../../models/integration.model';
import * as crypto from 'crypto';

@Injectable()
export class TikTokService {
    private readonly logger = new Logger(TikTokService.name);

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

    private createClient(accessToken: string): AxiosInstance {
        return axios.create({
            baseURL: 'https://open-api.tiktokglobalshop.com',
            headers: {
                'Content-Type': 'application/json',
                'x-tts-access-token': accessToken
            }
        });
    }

    async testConnection(
        userId: string,
        projectId: string,
        credentials: any
    ): Promise<boolean> {
        try {
            const client = this.createClient(credentials.accessToken as string);

            await client.get('/api/shop/get_authorized_shop');

            return true;
        } catch (error: any) {
            this.logger.error(
                `TikTok Shop connection test failed: ${error.message}`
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
            this.logger.error(`TikTok Shop sync failed: ${error.message}`);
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
        const client = this.createClient(integration.credentials.accessToken!);

        let pageToken = '';
        let hasMore = true;
        let totalSynced = 0;

        while (hasMore) {
            const response = await client.post('/api/products/search', {
                page_size: 100,
                page_token: pageToken
            });

            const products = response.data.data.products;

            for (const ttProduct of products) {
                await this.productModel.upsert({
                    id: crypto.randomUUID(),
                    projectId: integration.projectId,
                    userId: integration.userId,
                    name: ttProduct.title,
                    sku: ttProduct.skus[0]?.seller_sku || '',
                    description: ttProduct.description,
                    price: ttProduct.skus[0]?.price?.amount || 0,
                    stock:
                        ttProduct.skus[0]?.stock_infos?.[0]?.available_stock ||
                        0,
                    status: ttProduct.status === 'LIVE' ? 'active' : 'draft',
                    platformData: {
                        tiktok: {
                            id: ttProduct.id,
                            product_id: ttProduct.product_id
                        }
                    }
                });
                totalSynced++;
            }

            hasMore = response.data.data.more;
            pageToken = response.data.data.next_page_token;
        }

        await syncLog.update({ recordsProcessed: totalSynced });
    }

    private async pushProducts(
        integration: IntegrationWithCredentials,
        syncLog: SyncLog
    ): Promise<void> {
        const client = this.createClient(integration.credentials.accessToken!);

        const products = await this.productModel.findAll({
            where: { projectId: integration.projectId }
        });

        let totalSynced = 0;

        for (const product of products) {
            const ttProduct = {
                title: product.name,
                description: product.description,
                category_id: '0',
                brand_id: '',
                skus: [
                    {
                        seller_sku: product.sku,
                        price: {
                            amount: product.price.toString(),
                            currency: 'USD'
                        },
                        stock_infos: [
                            {
                                available_stock: product.stock,
                                warehouse_id: 'default'
                            }
                        ]
                    }
                ]
            };

            const ttId = product.platformData?.tiktok?.id;

            if (ttId) {
                await client.put(`/api/products/${ttId}`, ttProduct);
            } else {
                const response = await client.post('/api/products', ttProduct);
                await product.update({
                    platformData: {
                        ...product.platformData,
                        tiktok: { id: response.data.data.product_id }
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
        skuId: string,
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

        const client = this.createClient(credential.accessToken!);

        await client.post('/api/products/stocks/update', {
            product_id: productId,
            skus: [
                {
                    id: skuId,
                    stock_infos: [
                        {
                            available_stock: quantity,
                            warehouse_id: 'default'
                        }
                    ]
                }
            ]
        });
    }
}
