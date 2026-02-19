import {
    Controller,
    Logger,
    BadRequestException,
    NotFoundException
} from '@nestjs/common';
import { MessagePattern, RpcException } from '@nestjs/microservices';
import { ReceiptsService } from './receipts.service';

@Controller()
export class ReceiptsController {
    private readonly logger = new Logger(ReceiptsController.name);

    constructor(private readonly receiptsService: ReceiptsService) {}

    @MessagePattern('smartpurchase.receipts.create')
    async create(payload: any & { userId: string; authorization?: string }) {
        try {
            // Extract the userId and authorization from the flat payload
            const { userId, authorization, ...createReceiptDto } = payload;

            this.logger.log(
                'Creating receipt with data:',
                JSON.stringify(createReceiptDto, null, 2)
            );
            const result = await this.receiptsService.create(
                createReceiptDto,
                userId
            );
            this.logger.log(
                'Receipt created successfully:',
                result.receipt_number
            );
            return {
                success: true,
                message: 'Receipt created successfully',
                data: result
            };
        } catch (error) {
            this.logger.error('Error creating receipt:', error);

            // Handle different error types appropriately
            if (error instanceof BadRequestException) {
                throw new RpcException({
                    statusCode: 400,
                    message: error.message,
                    cause: 'BAD_REQUEST',
                    details: error.getResponse(),
                    timestamp: new Date().toISOString()
                });
            }

            if (error instanceof NotFoundException) {
                throw new RpcException({
                    statusCode: 404,
                    message: error.message,
                    cause: 'NOT_FOUND',
                    details: error.getResponse(),
                    timestamp: new Date().toISOString()
                });
            }

            // Handle database/sequelize errors
            if (error.name === 'SequelizeValidationError') {
                throw new RpcException({
                    statusCode: 400,
                    message: 'Validation error',
                    cause: 'VALIDATION_ERROR',
                    details:
                        error.errors?.map((e) => ({
                            field: e.path,
                            message: e.message
                        })) || [],
                    timestamp: new Date().toISOString()
                });
            }

            if (error.name === 'SequelizeUniqueConstraintError') {
                throw new RpcException({
                    statusCode: 409,
                    message: 'Duplicate entry',
                    cause: 'DUPLICATE_ENTRY',
                    details:
                        error.errors?.map((e) => ({
                            field: e.path,
                            message: e.message
                        })) || [],
                    timestamp: new Date().toISOString()
                });
            }

            // Generic error handling
            throw new RpcException({
                statusCode: error.status || 500,
                message: error.message || 'Failed to create receipt',
                cause: error.cause || 'INTERNAL_SERVER_ERROR',
                details: error.details || error.response || {},
                timestamp: new Date().toISOString()
            });
        }
    }

    @MessagePattern('smartpurchase.receipts.findAll')
    async findAll(payload: any & { userId: string; authorization?: string }) {
        try {
            // Extract the userId and authorization from the flat payload
            const { userId, authorization, ...filters } = payload;

            this.logger.log('Fetching all receipts');
            const result = await this.receiptsService.findAll(userId);
            this.logger.log(`Found ${result.length} receipts`);
            return {
                success: true,
                message: 'Receipts fetched successfully',
                data: result
            };
        } catch (error) {
            this.logger.error('Error fetching receipts:', error);

            throw new RpcException({
                statusCode: error.status || 500,
                message: error.message || 'Failed to fetch receipts',
                cause: error.cause || 'INTERNAL_SERVER_ERROR',
                details: error.details || error.response || {},
                timestamp: new Date().toISOString()
            });
        }
    }

    @MessagePattern('smartpurchase.receipts.findOne')
    async findOne(
        payload: any & { userId: string; authorization?: string; id: string }
    ) {
        try {
            // Extract the userId and authorization from the flat payload
            const { userId, authorization, id, ...rest } = payload;

            this.logger.log(`Fetching receipt with ID: ${id}`);
            const result = await this.receiptsService.findOne(id, userId);
            this.logger.log(`Found receipt: ${result.receipt_number}`);
            return {
                success: true,
                message: 'Receipt fetched successfully',
                data: result
            };
        } catch (error) {
            this.logger.error(`Error fetching receipt ${payload.id}:`, error);

            if (error instanceof NotFoundException) {
                throw new RpcException({
                    statusCode: 404,
                    message: error.message,
                    cause: 'NOT_FOUND',
                    details: {
                        receipt_id: payload.id,
                        ...(error.getResponse() as any)
                    },
                    timestamp: new Date().toISOString()
                });
            }

            throw new RpcException({
                statusCode: error.status || 500,
                message:
                    error.message ||
                    `Failed to fetch receipt with ID ${payload.id}`,
                cause: error.cause || 'INTERNAL_SERVER_ERROR',
                details: error.details ||
                    error.response || { receipt_id: payload.id },
                timestamp: new Date().toISOString()
            });
        }
    }

    @MessagePattern('smartpurchase.receipts.findByPO')
    async findByPurchaseOrder(
        payload: any & { userId: string; authorization?: string; po_id: string }
    ) {
        try {
            // Extract the userId and authorization from the flat payload
            const { userId, authorization, po_id, ...rest } = payload;

            this.logger.log(`Fetching receipts for PO: ${po_id}`);
            const result = await this.receiptsService.findByPurchaseOrder(
                po_id,
                userId
            );
            this.logger.log(`Found ${result.length} receipts for PO ${po_id}`);
            return {
                success: true,
                message: 'Receipts for purchase order fetched successfully',
                data: result
            };
        } catch (error) {
            this.logger.error(
                `Error fetching receipts for PO ${payload.po_id}:`,
                error
            );

            // Handle potential errors from purchaseOrdersService.findOne() in the service
            if (error instanceof NotFoundException) {
                throw new RpcException({
                    statusCode: 404,
                    message: error.message,
                    cause: 'NOT_FOUND',
                    details: {
                        po_id: payload.po_id,
                        ...(error.getResponse() as any)
                    },
                    timestamp: new Date().toISOString()
                });
            }

            throw new RpcException({
                statusCode: error.status || 500,
                message:
                    error.message ||
                    `Failed to fetch receipts for purchase order ${payload.po_id}`,
                cause: error.cause || 'INTERNAL_SERVER_ERROR',
                details: error.details ||
                    error.response || { po_id: payload.po_id },
                timestamp: new Date().toISOString()
            });
        }
    }
}
