import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { ShopifyService } from '../integrations/shopify/shopify.service';
import { WooCommerceService } from '../integrations/woocommerce/woocommerce.service';
import { BigCommerceService } from '../integrations/bigcommerce/bigcommerce.service';
import { AbandonedCart } from '../models/abandoned-cart.model';

@Injectable()
export class AbandonedCartService {
    private readonly logger = new Logger(AbandonedCartService.name);

    constructor(
        @InjectModel(AbandonedCart)
        private readonly abandonedCartModel: typeof AbandonedCart,

        private readonly shopifyService: ShopifyService,
        private readonly woocommerceService: WooCommerceService,
        private readonly bigcommerceService: BigCommerceService
    ) {}

    /**
     * Find all abandoned carts for a project
     */
    async findAll(
        userId: string,
        projectId: string,
        filters?: {
            platform?: string;
            startDate?: string;
            endDate?: string;
            minValue?: number;
            hasEmail?: boolean;
        }
    ): Promise<AbandonedCart[]> {
        const where: any = { userId, projectId };

        if (filters?.platform) {
            where.platform = filters.platform;
        }

        if (filters?.startDate) {
            where.createdAt = {
                ...where.createdAt,
                $gte: new Date(filters.startDate)
            };
        }

        if (filters?.endDate) {
            where.createdAt = {
                ...where.createdAt,
                $lte: new Date(filters.endDate)
            };
        }

        if (filters?.minValue) {
            where.total = { $gte: filters.minValue };
        }

        if (filters?.hasEmail !== undefined) {
            where.email = filters.hasEmail ? { $ne: null } : null;
        }

        return this.abandonedCartModel.findAll({
            where,
            order: [['createdAt', 'DESC']]
        });
    }

    /**
     * Get a single abandoned cart by ID
     */
    async findOne(
        userId: string,
        projectId: string,
        cartId: string
    ): Promise<AbandonedCart> {
        const cart = await this.abandonedCartModel.findOne({
            where: { userId, projectId, id: cartId }
        });

        if (!cart) {
            throw new NotFoundException(`Abandoned cart ${cartId} not found`);
        }

        return cart;
    }

    /**
     * Sync abandoned carts from a specific platform
     */
    async syncFromPlatform(
        userId: string,
        projectId: string,
        platform: string
    ): Promise<any> {
        this.logger.log(
            `Syncing abandoned carts from ${platform} for user ${userId}, project ${projectId}`
        );

        switch (platform.toLowerCase()) {
            case 'shopify':
                return this.shopifyService.syncAbandonedCarts(
                    userId,
                    projectId
                );
            case 'woocommerce':
                return this.woocommerceService.syncAbandonedCarts(
                    userId,
                    projectId
                );
            // case "bigcommerce":
            //   return this.bigcommerceService.syncAbandonedCarts(userId, projectId, options)
            default:
                throw new NotFoundException(
                    `Platform ${platform} not supported for cart sync`
                );
        }
    }

    /**
     * Sync abandoned carts from multiple platforms
     */
    async bulkSync(
        userId: string,
        projectId: string,
        platforms: string[]
    ): Promise<any> {
        const results: any[] = [];
        let totalCartsSynced = 0;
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
                    cartsSynced: result.synced,
                    totalCarts: result.total,
                    message: `Successfully synced ${result.synced} abandoned carts from ${platform}`
                });
                totalCartsSynced += result.synced;
                successfulSyncs++;
            } catch (error) {
                this.logger.error(
                    `Failed to sync carts from ${platform}: ${error.message}`
                );
                results.push({
                    platform,
                    status: 'failed',
                    cartsSynced: 0,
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
                totalCartsSynced
            }
        };
    }

    /**
     * Get abandoned cart statistics
     */
    async getStats(
        userId: string,
        projectId: string,
        platform?: string,
        days: number = 30
    ): Promise<any> {
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - days);

        const where: any = {
            userId,
            projectId,
            createdAt: { $gte: startDate }
        };

        if (platform) {
            where.platform = platform;
        }

        const carts = await this.abandonedCartModel.findAll({ where });

        const recovered = carts.filter((c) => c.completedAt !== null);
        const withEmail = carts.filter((c) => c.email !== null);
        const totalValue = carts.reduce(
            (sum, cart) => sum + (cart.total || 0),
            0
        );
        const recoveredValue = recovered.reduce(
            (sum, cart) => sum + (cart.total || 0),
            0
        );

        return {
            period: `Last ${days} days`,
            totalAbandoned: carts.length,
            totalValue: parseFloat(totalValue.toFixed(2)),
            averageCartValue:
                carts.length > 0
                    ? parseFloat((totalValue / carts.length).toFixed(2))
                    : 0,
            withEmail: withEmail.length,
            withoutEmail: carts.length - withEmail.length,
            recovered: recovered.length,
            recoveredValue: parseFloat(recoveredValue.toFixed(2)),
            recoveryRate:
                carts.length > 0
                    ? parseFloat(
                          ((recovered.length / carts.length) * 100).toFixed(2)
                      )
                    : 0,
            lostRevenue: parseFloat((totalValue - recoveredValue).toFixed(2))
        };
    }

    /**
     * Get platform-specific stats
     */
    async getPlatformStats(
        userId: string,
        projectId: string,
        platform: string,
        days: number = 30
    ): Promise<any> {
        this.logger.log(`Getting abandoned cart stats from ${platform}`);

        switch (platform.toLowerCase()) {
            case 'shopify':
                return this.shopifyService.getAbandonedCartStats(
                    userId,
                    projectId,
                    days
                );
            // case "woocommerce":
            //   return this.woocommerceService.getAbandonedCartStats(userId, projectId, days)
            // case "bigcommerce":
            //   return this.bigcommerceService.getAbandonedCartStats(userId, projectId, days)
            default:
                throw new NotFoundException(
                    `Platform ${platform} not supported`
                );
        }
    }

    /**
     * Send recovery email for a specific cart
     */
    async sendRecoveryEmail(
        userId: string,
        projectId: string,
        cartId: string
    ): Promise<any> {
        const cart = await this.findOne(userId, projectId, cartId);

        if (!cart.email) {
            throw new NotFoundException('Cart has no email address');
        }

        // Get recovery URL from platform
        let recoveryData: any;

        switch (cart.platform.toLowerCase()) {
            case 'shopify':
                recoveryData = await this.shopifyService.sendCartRecoveryEmail(
                    userId,
                    projectId,
                    cart.platformCartId
                );
                break;
            default:
                throw new NotFoundException(
                    `Recovery not supported for ${cart.platform}`
                );
        }

        // Update cart with recovery attempt
        await cart.update({
            lastRecoveryAttempt: new Date()
        });

        return {
            success: true,
            email: recoveryData.email,
            recoveryUrl: recoveryData.recoveryUrl,
            cartValue: recoveryData.cartValue
        };
    }

    /**
     * Mark cart as recovered
     */
    async markAsRecovered(
        userId: string,
        projectId: string,
        cartId: string
    ): Promise<AbandonedCart> {
        const cart = await this.findOne(userId, projectId, cartId);

        await cart.update({
            completedAt: new Date(),
            status: 'recovered'
        });

        return cart;
    }

    /**
     * Delete old abandoned carts
     */
    async cleanupOldCarts(
        userId: string,
        projectId: string,
        daysOld: number = 90
    ): Promise<{ deleted: number }> {
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - daysOld);

        const deleted = await this.abandonedCartModel.destroy({
            where: {
                userId,
                projectId,
                createdAt: { $lt: cutoffDate },
                completedAt: null
            }
        });

        this.logger.log(`Deleted ${deleted} old abandoned carts`);

        return { deleted };
    }
}
