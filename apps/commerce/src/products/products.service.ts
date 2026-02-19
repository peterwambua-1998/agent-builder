import {
    Injectable,
    NotFoundException,
    Inject,
    Logger,
    InternalServerErrorException
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { WooCommerceService } from '../integrations/woocommerce/woocommerce.service';
import { ShopifyService } from '../integrations/shopify/shopify.service';
import { BigCommerceService } from '../integrations/bigcommerce/bigcommerce.service';
import { MagentoService } from '../integrations/magento/magento.service';
import { TikTokService } from '../integrations/tiktok/tiktok.service';
import { FacebookService } from '../integrations/facebook/facebook.service';
import {
    PushProductsDto,
    PushProductsResponseDto,
    PushResult
} from './dto/push-products.dto';
import { firstValueFrom } from 'rxjs';
import { InjectModel } from '@nestjs/sequelize';
import { SyncLog } from '../models/sync-log.model';

@Injectable()
export class ProductsService {
    private readonly logger = new Logger(ProductsService.name);

    constructor(
        @Inject('CATALOG_SERVICE') private catalogServiceClient: ClientProxy,
        @Inject('INVENTORY_SERVICE') private inventoryClient: ClientProxy,
        private readonly woocommerceService: WooCommerceService,
        private readonly shopifyService: ShopifyService,
        @InjectModel(SyncLog)
        private readonly syncLogModel: typeof SyncLog
    ) {}

    async findAll(
        userId: string,
        projectId: string,
        search?: string
    ): Promise<any[]> {
        const products = await firstValueFrom(
            this.catalogServiceClient.send('crm.catalog.get_all_products', {
                userId,
                projectId,
                search
            })
        );
        return products;
    }

    async findOne(userId: string, projectId: string, id: string): Promise<any> {
        try {
            console.log('[findOne] Fetching product from catalog service', {
                id
            });

            const product = await firstValueFrom(
                this.catalogServiceClient.send(
                    'crm.catalog.get_product_by_id',
                    id
                ) // <-- send only the id
            );

            if (!product) {
                console.warn('[findOne] Product not found', { id });
                throw new NotFoundException('Product not found');
            }

            console.log('[findOne] Product found', product);
            return product;
        } catch (error) {
            console.error('[findOne] Error fetching product', { id, error });
            throw new InternalServerErrorException(
                `Failed to fetch product ${id}: ${error.message || JSON.stringify(error)}`
            );
        }
    }

    async getSyncLogs(
        userId: string,
        projectId: string,
        filters?: {
            platform?: string;
            entityType?: string;
            status?: string;
            entityId?: string;
            limit?: number;
            offset?: number;
        }
    ): Promise<{ logs: any[]; total: number }> {
        try {
            const where: any = { userId, projectId };

            if (filters?.platform) {
                where.platform = filters.platform;
            }
            if (filters?.entityType) {
                where.entityType = filters.entityType;
            }
            if (filters?.status) {
                where.status = filters.status;
            }
            if (filters?.entityId) {
                where.entityId = filters.entityId;
            }

            const limit = filters?.limit || 50;
            const offset = filters?.offset || 0;

            const { rows: logs, count: total } =
                await this.syncLogModel.findAndCountAll({
                    where,
                    limit,
                    offset,
                    order: [['syncedAt', 'DESC']]
                });

            this.logger.log(
                `Retrieved ${logs.length} sync logs for user ${userId}, project ${projectId}`
            );

            return { logs, total };
        } catch (error) {
            this.logger.error(`Failed to fetch sync logs: ${error.message}`);
            throw new InternalServerErrorException(
                `Failed to fetch sync logs: ${error.message}`
            );
        }
    }

    async create(userId: string, projectId: string, data: any): Promise<any> {
        return firstValueFrom(
            this.catalogServiceClient.send('crm.catalog.create_product', {
                userId,
                projectId,
                data
            })
        );
    }

    async update(
        userId: string,
        projectId: string,
        id: string,
        data: any
    ): Promise<any> {
        return firstValueFrom(
            this.catalogServiceClient.send('crm.catalog.update_product', {
                userId,
                projectId,
                id,
                data
            })
        );
    }

    async delete(userId: string, projectId: string, id: string): Promise<void> {
        await firstValueFrom(
            this.catalogServiceClient.send('crm.catalog.delete_product', {
                userId,
                projectId,
                id
            })
        );
    }

    async syncFromPlatform(
        userId: string,
        projectId: string,
        platforms: string[] | string
    ): Promise<any[]> {
        // return type as array of any
        const platformList = Array.isArray(platforms) ? platforms : [platforms];

        const results: any[] = []; // explicitly type the array

        for (const platform of platformList) {
            try {
                switch (platform) {
                    case 'woocommerce':
                        results.push(
                            await this.woocommerceService.syncProducts(
                                userId,
                                projectId
                            )
                        );
                        break;
                    case 'shopify':
                        results.push(
                            await this.shopifyService.syncProducts(
                                userId,
                                projectId
                            )
                        );
                        break;
                    default:
                        results.push({
                            platform,
                            error: `Platform ${platform} not supported`
                        });
                }
            } catch (err: any) {
                results.push({ platform, error: err.message });
            }
        }

        return results;
    }

    async bulkPushToPlatforms(
        userId: string,
        projectId: string,
        dto: PushProductsDto
    ): Promise<PushProductsResponseDto> {
        const results: PushResult[] = [];
        let totalVariants = 0;
        let successfulPushes = 0;
        let failedPushes = 0;

        console.log('[bulkPush] Starting bulk push', {
            userId,
            projectId,
            dto
        });

        for (const productId of dto.productIds) {
            let product;
            try {
                // Fetch product
                product = await this.findOne(userId, projectId, productId);

                if (!product) {
                    console.warn(`[bulkPush] Product not found: ${productId}`);
                    results.push({
                        productId,
                        //   productName: null,
                        //   platform: null,
                        status: 'failed',
                        variantsPushed: 0,
                        error: 'Product not found'
                    } as any);
                    failedPushes++;
                    continue; // skip to next product
                }

                console.log(
                    `[bulkPush] Processing product: ${product.id} - ${product.name}`
                );
                console.log(JSON.stringify(product, null, 2));
            } catch (error) {
                console.error(
                    `[bulkPush] Error fetching product ${productId}: ${error.message}`,
                    error.stack
                );
                results.push({
                    productId,
                    // productName: null,
                    // platform: null,
                    status: 'failed',
                    variantsPushed: 0,
                    error: error.message
                } as any);
                failedPushes++;
                continue;
            }

            // Get all variants
            const allVariants = product.ProductVariants || [];
            console.log(
                `[bulkPush] Found ${allVariants.length} variants for product ${product.id}`
            );

            // Enrich variants with stock
            const enrichedVariants = await Promise.all(
                allVariants.map(async (variant) => {
                    try {
                        const stockData = await firstValueFrom(
                            this.inventoryClient.send(
                                'crm.inventory.getStockByVariant',
                                {
                                    userId,
                                    projectId,
                                    variantId: variant.id
                                }
                            )
                        );

                        console.log(
                            `[bulkPush] Stock fetched for variant ${variant.id}`,
                            stockData?.data
                        );

                        return {
                            ...variant,
                            stocks: stockData?.data?.stocks || [],
                            totals: stockData?.data?.totals || {
                                total_quantity: 0,
                                total_reserved: 0,
                                available_quantity: 0
                            }
                        };
                    } catch (error) {
                        console.warn(
                            `[bulkPush] Could not fetch stock for variant ${variant.id}: ${error.message}`
                        );
                        return {
                            ...variant,
                            stocks: [],
                            totals: {
                                total_quantity: 0,
                                total_reserved: 0,
                                available_quantity: 0
                            }
                        };
                    }
                })
            );

            // Filter variants if selection specified
            const selectedVariantIds = dto.variantSelections?.[productId];
            const variantsToPush = selectedVariantIds
                ? enrichedVariants.filter((v) =>
                      selectedVariantIds.includes(v.id)
                  )
                : enrichedVariants;

            totalVariants += variantsToPush.length;
            console.log(
                `[bulkPush] Variants to push for product ${product.id}: ${variantsToPush.length}`
            );

            // Push to each platform
            for (const platform of dto.platforms) {
                try {
                    const result = await this.pushProductToPlatform(
                        userId,
                        projectId,
                        product,
                        variantsToPush,
                        platform
                    );

                    console.log(
                        `[bulkPush] Successfully pushed product ${product.id} to ${platform}`,
                        result
                    );

                    results.push({
                        productId: product.id,
                        productName: product.name,
                        platform,
                        status: 'success',
                        variantsPushed: variantsToPush.length,
                        message: result.message
                    });

                    successfulPushes++;
                } catch (error) {
                    console.error(
                        `[bulkPush] Failed to push product ${product.id} to ${platform}: ${error.message}`,
                        error.stack
                    );
                    results.push({
                        productId: product.id,
                        productName: product.name,
                        platform,
                        status: 'failed',
                        variantsPushed: 0,
                        error: error.message
                    });
                    failedPushes++;
                }
            }
        }

        const summary = {
            totalProducts: dto.productIds.length,
            totalVariants,
            successfulPushes,
            failedPushes
        };

        console.log('[bulkPush] Bulk push completed', summary);

        return { results, summary };
    }

    private async pushProductToPlatform(
        userId: string,
        projectId: string,
        product: any,
        variants: any[],
        platform: string
    ): Promise<any> {
        const productData = {
            product,
            variants,
            userId,
            projectId
        };

        switch (platform) {
            case 'shopify':
                return this.shopifyService.pushProductWithVariants(productData);
            case 'woocommerce':
                return this.woocommerceService.pushProductWithVariants(
                    productData
                );
            default:
                throw new Error(`Platform ${platform} not supported`);
        }
    }
}
