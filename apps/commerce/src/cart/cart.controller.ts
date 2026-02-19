import { Controller } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';
import { AbandonedCartService } from './cart.service';

@Controller()
export class AbandonedCartController {
    constructor(private readonly abandonedCartService: AbandonedCartService) {}

    @MessagePattern('ecommerce.abandonedCart.findAll')
    async findAll(payload: {
        userId: string;
        projectId: string;
        filters?: {
            platform?: string;
            startDate?: string;
            endDate?: string;
            minValue?: number;
            hasEmail?: boolean;
        };
    }) {
        return this.abandonedCartService.findAll(
            payload.userId,
            payload.projectId,
            payload.filters
        );
    }

    @MessagePattern('ecommerce.abandonedCart.findOne')
    async findOne(payload: {
        userId: string;
        projectId: string;
        cartId: string;
    }) {
        return this.abandonedCartService.findOne(
            payload.userId,
            payload.projectId,
            payload.cartId
        );
    }

    @MessagePattern('ecommerce.abandonedCart.syncFromPlatform')
    async syncFromPlatform(payload: {
        userId: string;
        projectId: string;
        platform: string;
        options?: { startDate?: string; endDate?: string };
    }) {
        return this.abandonedCartService.syncFromPlatform(
            payload.userId,
            payload.projectId,
            payload.platform
        );
    }

    @MessagePattern('ecommerce.abandonedCart.bulkSync')
    async bulkSync(payload: {
        userId: string;
        projectId: string;
        platforms: string[];
    }) {
        return this.abandonedCartService.bulkSync(
            payload.userId,
            payload.projectId,
            payload.platforms
        );
    }

    @MessagePattern('ecommerce.abandonedCart.getStats')
    async getStats(payload: {
        userId: string;
        projectId: string;
        platform?: string;
        days?: number;
    }) {
        return this.abandonedCartService.getStats(
            payload.userId,
            payload.projectId,
            payload.platform,
            payload.days
        );
    }

    @MessagePattern('ecommerce.abandonedCart.getPlatformStats')
    async getPlatformStats(payload: {
        userId: string;
        projectId: string;
        platform: string;
        days?: number;
    }) {
        return this.abandonedCartService.getPlatformStats(
            payload.userId,
            payload.projectId,
            payload.platform,
            payload.days
        );
    }

    @MessagePattern('ecommerce.abandonedCart.sendRecoveryEmail')
    async sendRecoveryEmail(payload: {
        userId: string;
        projectId: string;
        cartId: string;
    }) {
        return this.abandonedCartService.sendRecoveryEmail(
            payload.userId,
            payload.projectId,
            payload.cartId
        );
    }

    @MessagePattern('ecommerce.abandonedCart.markAsRecovered')
    async markAsRecovered(payload: {
        userId: string;
        projectId: string;
        cartId: string;
    }) {
        return this.abandonedCartService.markAsRecovered(
            payload.userId,
            payload.projectId,
            payload.cartId
        );
    }

    @MessagePattern('ecommerce.abandonedCart.cleanupOldCarts')
    async cleanupOldCarts(payload: {
        userId: string;
        projectId: string;
        daysOld?: number;
    }) {
        return this.abandonedCartService.cleanupOldCarts(
            payload.userId,
            payload.projectId,
            payload.daysOld
        );
    }
}
