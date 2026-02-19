import { Injectable, Logger } from '@nestjs/common';
import axios, { type AxiosInstance } from 'axios';
import { Integration } from '../../models/integration.model';
import { Product } from '../../models/product.model';
import { PlatformCredential } from '../../models/platform-credential.model';
import { mergeIntegrationWithCredentials } from '../../models/integration.model';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class WhatsAppService {
    private readonly logger = new Logger(WhatsAppService.name);

    constructor(
        @InjectModel(Integration)
        private readonly integrationModel: typeof Integration,

        @InjectModel(PlatformCredential)
        private readonly credentialModel: typeof PlatformCredential,

        @InjectModel(Product)
        private readonly productModel: typeof Product
    ) {}

    private createClient(accessToken: string): AxiosInstance {
        return axios.create({
            baseURL: 'https://graph.facebook.com/v18.0',
            headers: {
                Authorization: `Bearer ${accessToken}`,
                'Content-Type': 'application/json'
            }
        });
    }

    async testConnection(
        userId: string,
        projectId: string,
        credentials: { accessToken: string; phoneNumberId: string }
    ): Promise<boolean> {
        try {
            const client = this.createClient(credentials.accessToken);

            await client.get(`/${credentials.phoneNumberId}`);

            return true;
        } catch (error: any) {
            this.logger.error(
                `WhatsApp Business connection test failed: ${error.message}`
            );
            return false;
        }
    }

    async syncCatalog(integrationId: string): Promise<void> {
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

        const client = this.createClient(
            integrationWithCreds.credentials.accessToken!
        );

        const products = await this.productModel.findAll({
            where: { projectId: integration.projectId },
            limit: 500
        });

        const catalogItems = products.map((product) => ({
            retailer_id: product.sku,
            name: product.name,
            description: product.description,
            price: Math.round(product.price * 100),
            currency: 'USD',
            availability: product.stock > 0 ? 'in stock' : 'out of stock',
            image_url: product.imagesArray?.[0] || ''
        }));

        await client.post(
            `/${integrationWithCreds.credentials.catalogId}/items_batch`,
            {
                requests: catalogItems.map((item) => ({
                    method: 'UPDATE',
                    retailer_id: item.retailer_id,
                    data: item
                }))
            }
        );

        this.logger.log(
            `Synced ${catalogItems.length} products to WhatsApp catalog`
        );
    }

    async sendProductMessage(
        integrationId: string,
        recipientPhone: string,
        productSku: string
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

        const product = await this.productModel.findOne({
            where: {
                projectId: integration.projectId,
                sku: productSku
            }
        });

        if (!product) throw new Error('Product not found');

        const client = this.createClient(
            integrationWithCreds.credentials.accessToken!
        );

        await client.post(
            `/${integrationWithCreds.credentials.phoneNumberId}/messages`,
            {
                messaging_product: 'whatsapp',
                to: recipientPhone,
                type: 'interactive',
                interactive: {
                    type: 'product',
                    body: {
                        text: `Check out ${product.name}`
                    },
                    action: {
                        catalog_id: integrationWithCreds.credentials.catalogId,
                        product_retailer_id: product.sku
                    }
                }
            }
        );
    }
}
