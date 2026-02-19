import { Controller } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';
import { OrdersService } from './orders.service';
import { SyncOrdersDto } from './dto/sync-orders.dto';

@Controller()
export class OrdersController {
    constructor(private readonly ordersService: OrdersService) {}

    @MessagePattern('ecommerce.orders.findAll')
    async findAll(payload: {
        userId: string;
        projectId: string;
        filters?: {
            status?: string;
            platform?: string;
            startDate?: string;
            endDate?: string;
            search?: string;
        };
    }) {
        return this.ordersService.findAll(
            payload.userId,
            payload.projectId,
            payload.filters
        );
    }

    @MessagePattern('ecommerce.orders.findOne')
    async findOne(payload: { userId: string; projectId: string; id: string }) {
        return this.ordersService.findOne(
            payload.userId,
            payload.projectId,
            payload.id
        );
    }

    @MessagePattern('ecommerce.orders.sync')
    async sync(payload: {
        userId: string;
        projectId: string;
        data: SyncOrdersDto;
    }) {
        return this.ordersService.syncFromPlatforms(
            payload.userId,
            payload.projectId,
            payload.data
        );
    }

    @MessagePattern('ecommerce.orders.updateStatus')
    async updateStatus(payload: {
        userId: string;
        projectId: string;
        id: string;
        status: string;
    }) {
        return this.ordersService.updateStatus(
            payload.userId,
            payload.projectId,
            payload.id,
            payload.status
        );
    }

    @MessagePattern('ecommerce.orders.statistics')
    async getStatistics(payload: { userId: string; projectId: string }) {
        return this.ordersService.getStatistics(
            payload.userId,
            payload.projectId
        );
    }
}
