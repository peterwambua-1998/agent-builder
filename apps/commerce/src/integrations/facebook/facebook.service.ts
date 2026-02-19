import { Injectable, Logger } from '@nestjs/common';
import axios, { type AxiosInstance } from 'axios';
import { InjectModel } from '@nestjs/sequelize';
import { Integration } from '../../models/integration.model';
import { SyncLog } from '../../models/sync-log.model';
import { Product } from '../../models/product.model';
import { PlatformCredential } from '../../models/platform-credential.model';
import {
    mergeIntegrationWithCredentials,
    type IntegrationWithCredentials
} from '../../models/integration.model';
import * as crypto from 'crypto';

@Injectable()
export class FacebookService {
    private readonly logger = new Logger(FacebookService.name);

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
            baseURL: 'https://graph.facebook.com/v18.0',
            params: {
                access_token: accessToken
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

            await client.get(`/${credentials.catalogId}`);

            return true;
        } catch (error: any) {
            this.logger.error(
                `Facebook Marketplace connection test failed: ${error.message}`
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
            this.logger.error(
                `Facebook Marketplace sync failed: ${error.message}`
            );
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

        const response = await client.get(
            `/${integration.credentials.catalogId}/products`,
            {
                params: {
                    fields: 'id,name,description,price,availability,condition,brand,retailer_id',
                    limit: 100
                }
            }
        );

        const products = response.data.data;
        let totalSynced = 0;

        for (const fbProduct of products) {
            await this.productModel.upsert({
                id: crypto.randomUUID(),
                projectId: integration.projectId,
                userId: integration.userId,
                name: fbProduct.name,
                sku: fbProduct.retailer_id,
                description: fbProduct.description,
                price: Number.parseFloat(fbProduct.price) / 100,
                stock: fbProduct.availability === 'in stock' ? 100 : 0,
                status:
                    fbProduct.availability === 'in stock' ? 'active' : 'draft',
                platformData: {
                    facebook: {
                        id: fbProduct.id,
                        condition: fbProduct.condition,
                        brand: fbProduct.brand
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
            const fbProduct = {
                retailer_id: product.sku,
                name: product.name,
                description: product.description,
                price: Math.round(product.price * 100),
                currency: 'USD',
                availability: product.stock > 0 ? 'in stock' : 'out of stock',
                condition: 'new',
                url: `https://example.com/products/${product.sku}`,
                image_url:
                    product.images?.[0] || 'https://example.com/placeholder.jpg'
            };

            const fbId = product.platformData?.facebook?.id;

            if (fbId) {
                await client.post(`/${fbId}`, fbProduct);
            } else {
                const response = await client.post(
                    `/${integration.credentials.catalogId}/products`,
                    fbProduct
                );
                await product.update({
                    platformData: {
                        ...product.platformData,
                        facebook: { id: response.data.id }
                    }
                });
            }
            totalSynced++;
        }

        await syncLog.update({ recordsProcessed: totalSynced });
    }

    // async syncOrders(userId: string, projectId: string, dto?: any): Promise<{ synced: number; total: number }> {
    //   const credential = await this.credentialModel.findOne({
    //     where: { userId, projectId, platform: "facebook" },
    //   })

    //   if (!credential) {
    //     throw new Error("Facebook Marketplace credentials not found")
    //   }

    //   const client = this.createClient(credential.accessToken as string)

    //   const params: any = {
    //     fields: "id,order_status,created_time,items,buyer_details,estimated_payment_details",
    //     limit: 100,
    //   }

    //   // Add date filters if provided
    //   if (dto?.startDate) {
    //     params.since = new Date(dto.startDate).getTime() / 1000
    //   }
    //   if (dto?.endDate) {
    //     params.until = new Date(dto.endDate).getTime() / 1000
    //   }

    //   const response = await client.get(`/${credential.catalogId}/orders`, { params })
    //   const fbOrders = response.data.data
    //   const syncedOrders: any[] = []

    //   for (const fbOrder of fbOrders) {
    //     try {
    //       // Note: Customer and OrderItem models would need to be injected in constructor
    //       // This is a simplified version showing the structure
    //       syncedOrders.push(fbOrder)
    //     } catch (error: any) {
    //       this.logger.error(`Failed to sync Facebook order ${fbOrder.id}: ${error.message}`)
    //     }
    //   }

    //   return { synced: syncedOrders.length, total: fbOrders.length }
    // }
}
