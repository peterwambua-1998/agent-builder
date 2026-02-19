import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { InventoryStock } from '../models/inventory-stock.model';
import { StockAdjustment } from '../models/stock-adjustment.model';
import { Product } from '../models/product.model';
import { WooCommerceService } from '../integrations/woocommerce/woocommerce.service';
import { ShopifyService } from '../integrations/shopify/shopify.service';
import { BigCommerceService } from '../integrations/bigcommerce/bigcommerce.service';
import { MagentoService } from '../integrations/magento/magento.service';
import { TikTokService } from '../integrations/tiktok/tiktok.service';
import { FacebookService } from '../integrations/facebook/facebook.service';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class InventoryService {
    private readonly logger = new Logger(InventoryService.name);

    constructor(
        @InjectModel(InventoryStock)
        private readonly inventoryStockModel: typeof InventoryStock,

        @InjectModel(StockAdjustment)
        private readonly stockAdjustmentModel: typeof StockAdjustment,

        @InjectModel(Product)
        private readonly productModel: typeof Product,

        private readonly woocommerceService: WooCommerceService,
        private readonly shopifyService: ShopifyService,
        private readonly bigcommerceService: BigCommerceService,
        private readonly magentoService: MagentoService,
        private readonly tiktokService: TikTokService,
        private readonly facebookService: FacebookService
    ) {}

    async findAll(userId: string, projectId: string): Promise<any[]> {
        return this.productModel.findAll({
            where: { userId, projectId }
        });
    }

    async adjustStock(
        userId: string,
        projectId: string,
        data: any
    ): Promise<any> {
        const { productId, locationId, type, quantityChange, reason, notes } =
            data;

        const stock = await this.inventoryStockModel.findOne({
            where: { userId, projectId, productId, locationId }
        });

        const quantityBefore = stock?.quantity || 0;
        let quantityAfter = quantityBefore;

        if (type === 'add') {
            quantityAfter = quantityBefore + quantityChange;
        } else if (type === 'remove') {
            quantityAfter = quantityBefore - quantityChange;
        } else if (type === 'set') {
            quantityAfter = quantityChange;
        }

        if (stock) {
            await stock.update({
                quantity: quantityAfter,
                available: quantityAfter
            });
        } else {
            await this.inventoryStockModel.create({
                userId,
                projectId,
                productId,
                locationId,
                quantity: quantityAfter,
                available: quantityAfter,
                reserved: 0
            });
        }

        const adjustment = await this.stockAdjustmentModel.create({
            userId,
            projectId,
            productId,
            locationId,
            type,
            quantityBefore,
            quantityChange,
            quantityAfter,
            reason,
            notes
        });

        await this.productModel.update(
            { stockQuantity: quantityAfter },
            { where: { id: productId } }
        );

        return adjustment;
    }

    async bulkAdjust(
        userId: string,
        projectId: string,
        adjustments: any[]
    ): Promise<any> {
        const results: any[] = [];

        for (const adjustment of adjustments) {
            try {
                const result = await this.adjustStock(
                    userId,
                    projectId,
                    adjustment
                );
                results.push({ success: true, data: result });
            } catch (error) {
                results.push({ success: false, error: error.message });
            }
        }

        return results;
    }

    async getHistory(
        userId: string,
        projectId: string,
        productId: string
    ): Promise<StockAdjustment[]> {
        return this.stockAdjustmentModel.findAll({
            where: { userId, projectId, productId },
            order: [['createdAt', 'DESC']],
            limit: 50
        });
    }

    async syncFromPlatform(
        userId: string,
        projectId: string,
        platform: string
    ): Promise<any> {
        this.logger.log(
            `Syncing inventory from ${platform} for user ${userId}, project ${projectId}`
        );

        switch (platform.toLowerCase()) {
            case 'shopify':
                return this.shopifyService.syncInventory(userId, projectId);
            case 'woocommerce':
                return this.woocommerceService.syncInventory(userId, projectId);
            //   case "bigcommerce":
            //     return this.bigcommerceService.syncInventory(userId, projectId)
            //   case "magento":
            //     return this.magentoService.syncInventory(userId, projectId)
            //   case "tiktok":
            //     return this.tiktokService.syncInventory(userId, projectId)
            //   case "facebook":
            //     return this.facebookService.syncInventory(userId, projectId)
            default:
                throw new NotFoundException(
                    `Platform ${platform} not supported`
                );
        }
    }

    async bulkSync(
        userId: string,
        projectId: string,
        platforms: string[]
    ): Promise<any> {
        const results: any[] = [];
        let totalProductsSynced = 0;
        let successfulSyncs = 0;
        let failedSyncs = 0;

        for (const platform of platforms) {
            try {
                const result = await this.syncFromPlatform(
                    userId,
                    projectId,
                    platform
                );
                results.push({
                    platform,
                    status: 'success',
                    productsSynced: result.synced,
                    message: `Successfully synced ${result.synced} inventory items from ${platform}`
                });
                totalProductsSynced += result.synced;
                successfulSyncs++;
            } catch (error) {
                this.logger.error(
                    `Failed to sync inventory from ${platform}: ${error.message}`
                );
                results.push({
                    platform,
                    status: 'failed',
                    productsSynced: 0,
                    error: error.message
                });
                failedSyncs++;
            }
        }

        return {
            results,
            summary: {
                totalPlatforms: platforms.length,
                successfulSyncs,
                failedSyncs,
                totalProductsSynced
            }
        };
    }
}
