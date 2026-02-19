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
export class WixService {
    private readonly logger = new Logger(WixService.name);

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
            baseURL: 'https://www.wixapis.com',
            headers: {
                Authorization: accessToken,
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
            const client = this.createClient(credentials.accessToken as string);

            await client.get('/stores/v1/products/query');

            return true;
        } catch (error: any) {
            this.logger.error(`Wix connection test failed: ${error.message}`);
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
            this.logger.error(`Wix sync failed: ${error.message}`);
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

        const response = await client.post('/stores/v1/products/query', {
            query: {
                paging: {
                    limit: 100
                }
            }
        });

        const products = response.data.products || [];
        let totalSynced = 0;

        for (const wixProduct of products) {
            await this.productModel.upsert({
                id: crypto.randomUUID(),
                projectId: integration.projectId,
                userId: integration.userId,
                name: wixProduct.name,
                sku: wixProduct.sku,
                description: wixProduct.description,
                price: wixProduct.price?.price || 0,
                compareAtPrice: wixProduct.price?.comparePrice || null,
                stock: wixProduct.stock?.quantity || 0,
                status: wixProduct.visible ? 'active' : 'draft',
                platformData: {
                    wix: {
                        id: wixProduct.id,
                        productType: wixProduct.productType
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
        const client = this.createClient(integration.credentials.accessToken!);

        const products = await this.productModel.findAll({
            where: { projectId: integration.projectId }
        });

        let totalSynced = 0;

        for (const product of products) {
            const wixProduct = {
                name: product.name,
                sku: product.sku,
                description: product.description,
                price: {
                    price: product.price,
                    comparePrice: product.compareAtPrice,
                    currency: 'USD'
                },
                stock: {
                    quantity: product.stock,
                    trackQuantity: true
                },
                visible: product.status === 'active'
            };

            const wixId = product.platformData?.wix?.id;

            if (wixId) {
                await client.patch(`/stores/v1/products/${wixId}`, {
                    product: wixProduct
                });
            } else {
                const response = await client.post('/stores/v1/products', {
                    product: wixProduct
                });
                await product.update({
                    platformData: {
                        ...product.platformData,
                        wix: { id: response.data.product.id }
                    }
                });
            }
            totalSynced++;
        }

        await syncLog.update({ recordsProcessed: totalSynced });
    }
}
