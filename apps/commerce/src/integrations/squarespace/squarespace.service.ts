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
export class SquarespaceService {
    private readonly logger = new Logger(SquarespaceService.name);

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

    private createClient(apiKey: string): AxiosInstance {
        return axios.create({
            baseURL: 'https://api.squarespace.com/1.0',
            headers: {
                Authorization: `Bearer ${apiKey}`,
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
            const client = this.createClient(credentials.apiKey as string);

            await client.get('/commerce/products');

            return true;
        } catch (error: any) {
            this.logger.error(
                `Squarespace connection test failed: ${error.message}`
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
            this.logger.error(`Squarespace sync failed: ${error.message}`);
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
        const client = this.createClient(integration.credentials.apiKey!);

        const response = await client.get('/commerce/products');
        const products = response.data.products || [];

        let totalSynced = 0;

        for (const sqProduct of products) {
            await this.productModel.upsert({
                id: crypto.randomUUID(),
                projectId: integration.projectId,
                userId: integration.userId,
                name: sqProduct.name,
                sku: sqProduct.sku,
                description: sqProduct.description,
                price: sqProduct.variants?.[0]?.priceMoney?.value / 100 || 0,
                stock: sqProduct.variants?.[0]?.stock?.quantity || 0,
                status: sqProduct.isVisible ? 'active' : 'draft',
                platformData: {
                    squarespace: {
                        id: sqProduct.id,
                        type: sqProduct.type
                    }
                }
            });
            totalSynced++;
        }

        await syncLog.update({ recordsProcessed: totalSynced });
    }
}
