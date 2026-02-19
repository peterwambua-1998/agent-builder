import { Controller } from '@nestjs/common';
import { MessagePattern, RpcException } from '@nestjs/microservices';
import { PurchaseOrdersService } from './purchase-orders.service';
import { HttpStatus } from '@nestjs/common';

@Controller()
export class PurchaseOrdersController {
    constructor(
        private readonly purchaseOrdersService: PurchaseOrdersService
    ) {}

    @MessagePattern('smartpurchase.purchaseOrders.create')
    async create(payload: any & { userId: string; authorization?: string }) {
        try {
            // Extract the userId and authorization from the flat payload
            const { userId, authorization, ...createPurchaseOrderDto } =
                payload;

            const result = await this.purchaseOrdersService.create(
                createPurchaseOrderDto,
                userId
            );
            return {
                success: true,
                data: result,
                message: 'Purchase order created successfully'
            };
        } catch (error) {
            throw new RpcException({
                statusCode: this.getStatusCode(error),
                message: error.message || 'Failed to create purchase order',
                error: error.name || 'CreatePurchaseOrderError',
                details: error.stack
            });
        }
    }

    @MessagePattern('smartpurchase.purchaseOrders.findAll')
    async findAll(payload: { userId: string; authorization?: string }) {
        try {
            // Extract the userId and authorization from the payload
            const { userId, authorization } = payload;

            const result = await this.purchaseOrdersService.findAll(userId);
            return {
                success: true,
                data: result,
                message: 'Purchase orders retrieved successfully'
            };
        } catch (error) {
            throw new RpcException({
                statusCode: this.getStatusCode(error),
                message: error.message || 'Failed to fetch purchase orders',
                error: error.name || 'FetchPurchaseOrdersError',
                details: error.stack
            });
        }
    }

    @MessagePattern('smartpurchase.purchaseOrders.findOne')
    async findOne(payload: {
        id: string;
        userId: string;
        authorization?: string;
    }) {
        try {
            // Extract the userId and authorization from the payload
            const { id, userId, authorization } = payload;

            const result = await this.purchaseOrdersService.findOne(id, userId);
            return {
                success: true,
                data: result,
                message: 'Purchase order retrieved successfully'
            };
        } catch (error) {
            throw new RpcException({
                statusCode: this.getStatusCode(error),
                message:
                    error.message ||
                    `Failed to fetch purchase order with ID ${payload.id}`,
                error: error.name || 'FetchPurchaseOrderError',
                details: error.stack
            });
        }
    }

    @MessagePattern('smartpurchase.purchaseOrders.update')
    async update(payload: {
        id: string;
        userId: string;
        authorization?: string;
        [key: string]: any;
    }) {
        try {
            // Extract the userId, authorization, and id from the payload
            const { id, userId, authorization, ...updateData } = payload;

            const result = await this.purchaseOrdersService.update(
                id,
                updateData,
                userId
            );
            return {
                success: true,
                data: result,
                message: 'Purchase order updated successfully'
            };
        } catch (error) {
            throw new RpcException({
                statusCode: this.getStatusCode(error),
                message:
                    error.message ||
                    `Failed to update purchase order with ID ${payload.id}`,
                error: error.name || 'UpdatePurchaseOrderError',
                details: error.stack
            });
        }
    }

    @MessagePattern('smartpurchase.purchaseOrders.approve')
    async approve(payload: {
        id: string;
        approver_id: string;
        comments?: string;
        userId: string;
        authorization?: string;
    }) {
        try {
            // Extract the userId and authorization from the payload
            const { id, approver_id, comments, userId, authorization } =
                payload;

            const result = await this.purchaseOrdersService.approve(
                id,
                approver_id,
                userId,
                comments
            );
            return {
                success: true,
                data: result,
                message: 'Purchase order approved successfully'
            };
        } catch (error) {
            throw new RpcException({
                statusCode: this.getStatusCode(error),
                message:
                    error.message ||
                    `Failed to approve purchase order with ID ${payload.id}`,
                error: error.name || 'ApprovePurchaseOrderError',
                details: error.stack
            });
        }
    }

    @MessagePattern('smartpurchase.purchaseOrders.reject')
    async reject(payload: {
        id: string;
        approver_id: string;
        comments: string;
        userId: string;
        authorization?: string;
    }) {
        try {
            // Extract the userId and authorization from the payload
            const { id, approver_id, comments, userId, authorization } =
                payload;

            const result = await this.purchaseOrdersService.reject(
                id,
                approver_id,
                comments,
                userId
            );
            return {
                success: true,
                data: result,
                message: 'Purchase order rejected successfully'
            };
        } catch (error) {
            throw new RpcException({
                statusCode: this.getStatusCode(error),
                message:
                    error.message ||
                    `Failed to reject purchase order with ID ${payload.id}`,
                error: error.name || 'RejectPurchaseOrderError',
                details: error.stack
            });
        }
    }

    private getStatusCode(error: any): number {
        if (error.name === 'NotFoundException') return HttpStatus.NOT_FOUND;
        if (error.name === 'BadRequestException') return HttpStatus.BAD_REQUEST;
        if (error.name === 'UnauthorizedException')
            return HttpStatus.UNAUTHORIZED;
        if (error.name === 'ForbiddenException') return HttpStatus.FORBIDDEN;
        if (error.name === 'ConflictException') return HttpStatus.CONFLICT;
        if (error.name === 'SequelizeUniqueConstraintError')
            return HttpStatus.CONFLICT;
        if (error.name === 'SequelizeValidationError')
            return HttpStatus.BAD_REQUEST;
        return HttpStatus.INTERNAL_SERVER_ERROR;
    }
}
