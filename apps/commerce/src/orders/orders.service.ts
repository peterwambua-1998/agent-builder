import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { Order } from '../models/order.model';
import { InjectModel } from '@nestjs/sequelize';
import { OrderItem } from '../models/order-item.model';
import { Customer } from '../models/customer.model';
import { WooCommerceService } from '../integrations/woocommerce/woocommerce.service';
import { ShopifyService } from '../integrations/shopify/shopify.service';
import { BigCommerceService } from '../integrations/bigcommerce/bigcommerce.service';
import { MagentoService } from '../integrations/magento/magento.service';
import { TikTokService } from '../integrations/tiktok/tiktok.service';
import { FacebookService } from '../integrations/facebook/facebook.service';
import { Op } from 'sequelize';
import {
    OrderSyncResult,
    SyncOrdersDto,
    SyncOrdersResponseDto
} from './dto/sync-orders.dto';

@Injectable()
export class OrdersService {
    private readonly logger = new Logger(OrdersService.name);

    constructor(
        @InjectModel(Order)
        private readonly orderModel: typeof Order,

        @InjectModel(OrderItem)
        private readonly orderItemModel: typeof OrderItem,

        @InjectModel(Customer)
        private readonly customerModel: typeof Customer,

        private readonly woocommerceService: WooCommerceService,
        private readonly shopifyService: ShopifyService,
        private readonly bigcommerceService: BigCommerceService,
        private readonly magentoService: MagentoService,
        private readonly tiktokService: TikTokService,
        private readonly facebookService: FacebookService
    ) {}

    async findAll(
        userId: string,
        projectId: string,
        filters?: {
            status?: string;
            platform?: string;
            startDate?: string;
            endDate?: string;
            search?: string;
        }
    ): Promise<Order[]> {
        const where: any = { userId, projectId };

        if (filters?.status) {
            where.status = filters.status;
        }

        if (filters?.platform) {
            where.platform = filters.platform;
        }

        if (filters?.startDate || filters?.endDate) {
            where.orderDate = {};
            if (filters.startDate) {
                where.orderDate[Op.gte] = new Date(filters.startDate);
            }
            if (filters.endDate) {
                where.orderDate[Op.lte] = new Date(filters.endDate);
            }
        }

        if (filters?.search) {
            where[Op.or] = [
                { orderNumber: { [Op.iLike]: `%${filters.search}%` } },
                { platformOrderId: { [Op.iLike]: `%${filters.search}%` } }
            ];
        }

        return this.orderModel.findAll({
            where,
            include: [
                {
                    model: Customer,
                    as: 'customer'
                },
                {
                    model: OrderItem,
                    as: 'items'
                }
            ],
            order: [['orderDate', 'DESC']]
        });
    }

    async findOne(
        userId: string,
        projectId: string,
        id: string
    ): Promise<Order> {
        const order = await this.orderModel.findOne({
            where: { id, userId, projectId },
            include: [
                {
                    model: Customer,
                    as: 'customer'
                },
                {
                    model: OrderItem,
                    as: 'items'
                }
            ]
        });

        if (!order) {
            throw new NotFoundException('Order not found');
        }

        return order;
    }

    async syncFromPlatforms(
        userId: string,
        projectId: string,
        dto: SyncOrdersDto
    ): Promise<SyncOrdersResponseDto> {
        const results: OrderSyncResult[] = [];
        let totalOrdersSynced = 0;
        let successfulSyncs = 0;
        let failedSyncs = 0;

        for (const platform of dto.platforms) {
            try {
                const result = await this.syncFromPlatform(
                    userId,
                    projectId,
                    platform,
                    dto
                );
                results.push({
                    platform,
                    status: 'success',
                    ordersSynced: result.synced,
                    message: `Successfully synced ${result.synced} orders from ${platform}`
                });
                totalOrdersSynced += result.synced;
                successfulSyncs++;
            } catch (error) {
                this.logger.error(
                    `Failed to sync orders from ${platform}: ${error.message}`
                );
                results.push({
                    platform,
                    status: 'failed',
                    ordersSynced: 0,
                    error: error.message
                });
                failedSyncs++;
            }
        }

        return {
            results,
            summary: {
                totalPlatforms: dto.platforms.length,
                successfulSyncs,
                failedSyncs,
                totalOrdersSynced
            }
        };
    }

    private async syncFromPlatform(
        userId: string,
        projectId: string,
        platform: string,
        dto: SyncOrdersDto
    ): Promise<{ synced: number; total: number }> {
        switch (platform.toLowerCase()) {
            case 'shopify':
                return this.shopifyService.syncOrders(userId, projectId, dto);
            case 'woocommerce':
                return this.woocommerceService.syncOrders(
                    userId,
                    projectId,
                    dto
                );
            case 'bigcommerce':
                return this.bigcommerceService.syncOrders(
                    userId,
                    projectId,
                    dto
                );
            //   case "magento":
            //     return this.magentoService.syncOrders(userId, projectId, dto)
            //   case "tiktok":
            //     return this.tiktokService.syncOrders(userId, projectId, dto)
            //   case "facebook":
            //     return this.facebookService.syncOrders(userId, projectId, dto)
            default:
                throw new NotFoundException(
                    `Platform ${platform} not supported`
                );
        }
    }

    async updateStatus(
        userId: string,
        projectId: string,
        id: string,
        status: string
    ): Promise<Order> {
        const order = await this.findOne(userId, projectId, id);
        await order.update({ status });
        return order;
    }

    async getStatistics(userId: string, projectId: string): Promise<any> {
        const orders = await this.orderModel.findAll({
            where: { userId, projectId },
            attributes: ['status', 'total', 'platform']
        });

        const stats = {
            total: orders.length,
            byStatus: {} as Record<string, number>,
            byPlatform: {} as Record<string, number>,
            totalRevenue: 0
        };

        orders.forEach((order) => {
            // Count by status
            stats.byStatus[order.status] =
                (stats.byStatus[order.status] || 0) + 1;

            // Count by platform
            if (order.platform) {
                stats.byPlatform[order.platform] =
                    (stats.byPlatform[order.platform] || 0) + 1;
            }

            // Sum revenue
            stats.totalRevenue += Number(order.total) || 0;
        });

        return stats;
    }
}
