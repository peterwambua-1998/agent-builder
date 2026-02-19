import { Injectable, Logger } from '@nestjs/common';
import { ProductSync } from '../models/product-sync.model';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class ProductSyncService {
    private readonly logger = new Logger(ProductSyncService.name);

    constructor(
        @InjectModel(ProductSync)
        private readonly productSyncModel: typeof ProductSync
    ) {}
    /**
     * Record a successful sync
     */
    async recordSync(data: {
        userId: string;
        projectId: string;
        productId: string;
        platform: string;
        platformProductId: string;
        variantCount?: number;
    }): Promise<ProductSync> {
        const [sync] = await this.productSyncModel.upsert({
            userId: data.userId,
            projectId: data.projectId,
            productId: data.productId,
            platform: data.platform as any,
            status: 'synced',
            platformProductId: data.platformProductId,
            lastSyncedAt: new Date(),
            variantCount: data.variantCount || 0,
            lastError: undefined
        });

        // this.logger.log(
        //     `Recorded sync for product ${data.productId} to ${data.platform} (Platform ID: ${data.platformProductId})`
        // );

        return sync;
    }

    /**
     * Record a failed sync
     */
    async recordFailure(data: {
        userId: string;
        projectId: string;
        productId: string;
        platform: string;
        error: string;
    }): Promise<ProductSync> {
        const [sync] = await this.productSyncModel.upsert({
            userId: data.userId,
            projectId: data.projectId,
            productId: data.productId,
            platform: data.platform as any,
            status: 'failed',
            lastError: data.error,
            lastSyncedAt: new Date()
        });

        this.logger.warn(
            `Recorded failed sync for product ${data.productId} to ${data.platform}: ${data.error}`
        );

        return sync;
    }

    /**
     * Get sync status for a product across all platforms
     */
    async getProductSyncStatus(
        userId: string,
        projectId: string,
        productId: string
    ): Promise<ProductSync[]> {
        return this.productSyncModel.findAll({
            where: { userId, projectId, productId },
            order: [['lastSyncedAt', 'DESC']]
        });
    }

    /**
     * Get sync status for multiple products
     */
    async getBulkSyncStatus(
        userId: string,
        projectId: string,
        productIds: string[]
    ): Promise<Map<string, ProductSync[]>> {
        const syncs = await this.productSyncModel.findAll({
            where: { userId, projectId, productId: productIds },
            order: [['lastSyncedAt', 'DESC']]
        });

        const syncMap = new Map<string, ProductSync[]>();

        for (const sync of syncs) {
            if (!syncMap.has(sync.productId)) {
                syncMap.set(sync.productId, []);
            }
            syncMap.get(sync.productId)!.push(sync);
        }

        return syncMap;
    }

    /**
     * Get all synced products for a platform
     */
    async getSyncedProductsByPlatform(
        userId: string,
        projectId: string,
        platform: string
    ): Promise<ProductSync[]> {
        return this.productSyncModel.findAll({
            where: {
                userId,
                projectId,
                platform,
                status: 'synced'
            },
            order: [['lastSyncedAt', 'DESC']]
        });
    }

    /**
     * Check if a product is synced to a specific platform
     */
    async isSynced(
        userId: string,
        projectId: string,
        productId: string,
        platform: string
    ): Promise<boolean> {
        const sync = await this.productSyncModel.findOne({
            where: { userId, projectId, productId, platform, status: 'synced' }
        });

        return !!sync;
    }

    /**
     * Get sync statistics
     */
    async getSyncStats(
        userId: string,
        projectId: string
    ): Promise<{
        totalProducts: number;
        syncedByPlatform: Record<string, number>;
        failedByPlatform: Record<string, number>;
    }> {
        const syncs = await this.productSyncModel.findAll({
            where: { userId, projectId }
        });

        const uniqueProducts = new Set(syncs.map((s) => s.productId));
        const syncedByPlatform: Record<string, number> = {};
        const failedByPlatform: Record<string, number> = {};

        for (const sync of syncs) {
            if (sync.status === 'synced') {
                syncedByPlatform[sync.platform] =
                    (syncedByPlatform[sync.platform] || 0) + 1;
            } else if (sync.status === 'failed') {
                failedByPlatform[sync.platform] =
                    (failedByPlatform[sync.platform] || 0) + 1;
            }
        }

        return {
            totalProducts: uniqueProducts.size,
            syncedByPlatform,
            failedByPlatform
        };
    }
}
