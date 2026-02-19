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
export class OpenCartService {
    private readonly logger = new Logger(OpenCartService.name);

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
            baseURL: `${storeUrl}/index.php?route=api`,
            params: {
                api_token: apiKey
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

            await client.get('/product/products');

            return true;
        } catch (error: any) {
            this.logger.error(
                `OpenCart connection test failed: ${error.message}`
            );
            return false;
        }
    }

    async syncProducts(
        integrationId: string,
        direction: 'pull'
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
            await this.pullProducts(integrationWithCreds, syncLog);

            await syncLog.update({
                status: 'completed',
                completedAt: new Date()
            });
        } catch (error: any) {
            this.logger.error(`OpenCart sync failed: ${error.message}`);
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

        const response = await client.get('/product/products');
        const products = response.data.products || [];

        let totalSynced = 0;

        for (const ocProduct of products) {
            await this.productModel.upsert({
                id: crypto.randomUUID(),
                projectId: integration.projectId,
                userId: integration.userId,
                name: ocProduct.name,
                sku: ocProduct.sku || ocProduct.model,
                description: ocProduct.description,
                price: Number.parseFloat(ocProduct.price),
                stock: Number.parseInt(ocProduct.quantity) || 0,
                status: ocProduct.status === '1' ? 'active' : 'draft',
                platformData: {
                    opencart: {
                        id: ocProduct.product_id,
                        model: ocProduct.model
                    }
                }
            });
            totalSynced++;
        }

        await syncLog.update({ recordsProcessed: totalSynced });
    }
}
