import { Controller } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';
import { InventoryService } from './inventory.service';

@Controller()
export class InventoryController {
    constructor(private readonly inventoryService: InventoryService) {}

    @MessagePattern('ecommerce.inventory.findAll')
    async findAll(payload: { userId: string; projectId: string }) {
        return this.inventoryService.findAll(payload.userId, payload.projectId);
    }

    @MessagePattern('ecommerce.inventory.adjustStock')
    async adjustStock(payload: {
        userId: string;
        projectId: string;
        data: any;
    }) {
        return this.inventoryService.adjustStock(
            payload.userId,
            payload.projectId,
            payload.data
        );
    }

    @MessagePattern('ecommerce.inventory.bulkAdjust')
    async bulkAdjust(payload: {
        userId: string;
        projectId: string;
        adjustments: any[];
    }) {
        return this.inventoryService.bulkAdjust(
            payload.userId,
            payload.projectId,
            payload.adjustments
        );
    }

    @MessagePattern('ecommerce.inventory.getHistory')
    async getHistory(payload: {
        userId: string;
        projectId: string;
        productId: string;
    }) {
        return this.inventoryService.getHistory(
            payload.userId,
            payload.projectId,
            payload.productId
        );
    }

    @MessagePattern('ecommerce.inventory.syncFromPlatform')
    async syncFromPlatform(payload: {
        userId: string;
        projectId: string;
        platform: string;
    }) {
        return this.inventoryService.syncFromPlatform(
            payload.userId,
            payload.projectId,
            payload.platform
        );
    }

    @MessagePattern('ecommerce.inventory.bulkSync')
    async bulkSync(payload: {
        userId: string;
        projectId: string;
        platforms: string[];
    }) {
        return this.inventoryService.bulkSync(
            payload.userId,
            payload.projectId,
            payload.platforms
        );
    }
}
