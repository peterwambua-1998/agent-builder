import { Injectable, Logger } from '@nestjs/common';
import axios, { type AxiosInstance } from 'axios';
import { Integration } from '../../models/integration.model';
import { SyncLog } from '../../models/sync-log.model';
import { Product } from '../../models/product.model';
import { PlatformCredential } from '../../models/platform-credential.model';
import {
    mergeIntegrationWithCredentials,
    type IntegrationWithCredentials
} from '../../models/integration.model';
import * as crypto from 'crypto';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class PrestaShopService {
    private readonly logger = new Logger(PrestaShopService.name);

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

    private createClient(storeUrl: string, apiKey: string): AxiosInstance {
        return axios.create({
            baseURL: `${storeUrl}/api`,
            auth: {
                username: apiKey,
                password: ''
            },
            headers: {
                'Output-Format': 'JSON'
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
                credentials.apiKey as string
            );

            await client.get('/');

            return true;
        } catch (error: any) {
            this.logger.error(
                `PrestaShop connection test failed: ${error.message}`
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
            this.logger.error(`PrestaShop sync failed: ${error.message}`);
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
            integration.credentials.storeUrl!,
            integration.credentials.apiKey!
        );

        const response = await client.get('/products', {
            params: { display: 'full' }
        });

        const products = Array.isArray(response.data.products)
            ? response.data.products
            : [response.data.products];

        let totalSynced = 0;

        for (const psProduct of products) {
            const product = psProduct.product || psProduct;

            await this.productModel.upsert({
                id: crypto.randomUUID(),
                projectId: integration.projectId,
                userId: integration.userId,
                name: product.name,
                sku: product.reference,
                description: product.description || '',
                price: Number.parseFloat(product.price),
                stock: Number.parseInt(product.quantity) || 0,
                status: product.active === '1' ? 'active' : 'draft',
                platformData: {
                    prestashop: {
                        id: product.id,
                        id_category_default: product.id_category_default
                    }
                }
            });
            totalSynced++;
        }

        await syncLog.update({ recordsProcessed: totalSynced });
    }

    private async pushProducts(
        integration: IntegrationWithCredentials,
        syncLog: SyncLog
    ): Promise<void> {
        const client = this.createClient(
            integration.credentials.storeUrl!,
            integration.credentials.apiKey!
        );

        const products = await this.productModel.findAll({
            where: { projectId: integration.projectId }
        });

        let totalSynced = 0;

        for (const product of products) {
            const psProduct = {
                product: {
                    reference: product.sku,
                    name: product.name,
                    description: product.description,
                    price: product.price,
                    quantity: product.stock,
                    active: product.status === 'active' ? 1 : 0
                }
            };

            const psId = product.platformData?.prestashop?.id;

            if (psId) {
                await client.put(`/products/${psId}`, psProduct);
            } else {
                const response = await client.post('/products', psProduct);
                await product.update({
                    platformData: {
                        ...product.platformData,
                        prestashop: { id: response.data.product.id }
                    }
                });
            }
            totalSynced++;
        }

        await syncLog.update({ recordsProcessed: totalSynced });
    }
}
