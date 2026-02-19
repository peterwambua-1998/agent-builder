import { Controller, Logger } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';
import { ProductsService } from './products.service';
import { PushProductsDto } from './dto/push-products.dto';

type SyncPayload = {
    userId: string;
    projectId: string;
    platforms: string | string[];
};

@Controller()
export class ProductsController {
    private readonly logger = new Logger(ProductsController.name);

    constructor(private readonly productsService: ProductsService) {
        this.logger.log('ProductsController initialized');
    }

    @MessagePattern('ecommerce.products.findAll')
    async findAll(payload: {
        userId: string;
        projectId: string;
        search?: string;
    }) {
        this.logger.log('Received findAll message', payload);
        return this.productsService.findAll(
            payload.userId,
            payload.projectId,
            payload.search
        );
    }

    @MessagePattern('ecommerce.products.findOne')
    async findOne(payload: { userId: string; projectId: string; id: string }) {
        return this.productsService.findOne(
            payload.userId,
            payload.projectId,
            payload.id
        );
    }

    @MessagePattern('ecommerce.products.syncLogs')
    async getSyncLogsHandler(payload: {
        userId: string;
        projectId: string;
        filters?: {
            platform?: string;
            entityType?: string;
            status?: string;
            entityId?: string;
            limit?: number;
            offset?: number;
        };
    }) {
        this.logger.log('Received syncLogs message', payload);
        return this.productsService.getSyncLogs(
            payload.userId,
            payload.projectId,
            payload.filters
        );
    }

    @MessagePattern('ecommerce.products.create')
    async create(payload: { userId: string; projectId: string; data: any }) {
        return this.productsService.create(
            payload.userId,
            payload.projectId,
            payload.data
        );
    }

    @MessagePattern('ecommerce.products.update')
    async update(payload: {
        userId: string;
        projectId: string;
        id: string;
        data: any;
    }) {
        return this.productsService.update(
            payload.userId,
            payload.projectId,
            payload.id,
            payload.data
        );
    }

    @MessagePattern('ecommerce.products.delete')
    async delete(payload: { userId: string; projectId: string; id: string }) {
        return this.productsService.delete(
            payload.userId,
            payload.projectId,
            payload.id
        );
    }

    @MessagePattern('ecommerce.products.sync')
    async sync(payload: SyncPayload) {
        return this.productsService.syncFromPlatform(
            payload.userId,
            payload.projectId,
            payload.platforms
        );
    }

    @MessagePattern('ecommerce.products.bulkPush')
    async bulkPushRPC(payload: {
        userId: string;
        projectId: string;
        data: PushProductsDto;
    }) {
        console.log('[RPC] bulkPush payload received:', payload);
        try {
            const result = await this.productsService.bulkPushToPlatforms(
                payload.userId,
                payload.projectId,
                payload.data
            );
            console.log('[RPC] bulkPush result:', result);
            return result;
        } catch (error) {
            console.error('[RPC] bulkPush failed:', error.stack);
            return {
                status: 'error',
                message: error.message || 'Failed to push products',
                details: error.stack,
                payload // log the data that caused the error
            };
        }
    }
}
