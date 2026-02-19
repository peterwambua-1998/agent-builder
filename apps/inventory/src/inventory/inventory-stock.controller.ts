import { Controller, BadRequestException, Logger } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { InventoryStockService } from './inventory-stock.service';
import type { CreateStockDto } from './dto/create-stock.dto';
import type { AdjustStockDto } from './dto/adjust-stock.dto';
import type { TransferStockDto } from './dto/transfer-stock.dto';
import type { InventoryStock } from './models/inventory-stock.model';
import { ApiResponseDto } from '../common/dto/api-response.dto';

interface RequestPayload {
    projectId: string;
    userId: string;
    data?: any;
    params?: any;
    query?: any;
}

@Controller()
export class InventoryStockController {
    private readonly logger = new Logger(InventoryStockController.name);

    constructor(private readonly inventoryService: InventoryStockService) {}

    private validateProjectId(projectId: any): void {
        if (
            !projectId ||
            typeof projectId !== 'string' ||
            projectId.trim() === ''
        ) {
            throw new BadRequestException(
                'Missing or invalid projectId parameter'
            );
        }
    }

    private validateRequiredParams(
        params: any,
        requiredFields: string[]
    ): void {
        if (!params || typeof params !== 'object') {
            throw new BadRequestException('Missing or invalid params object');
        }

        for (const field of requiredFields) {
            if (
                !params[field] ||
                typeof params[field] !== 'string' ||
                params[field].trim() === ''
            ) {
                throw new BadRequestException(
                    `Missing or invalid required parameter: ${field}`
                );
            }
        }
    }

    private validateData(data: any, requiredFields: string[]): void {
        console.log('data===', data);
        console.log('requiredFields===', requiredFields);

        if (!data || typeof data !== 'object') {
            throw new BadRequestException('Missing or invalid data object');
        }

        for (const field of requiredFields) {
            if (
                data[field] === undefined ||
                data[field] === null ||
                data[field] === ''
            ) {
                throw new BadRequestException(
                    `Missing required field in data: ${field}`
                );
            }
        }
    }

    @MessagePattern('crm.inventory.createOrUpdateStock')
    async createOrUpdateStock(
        @Payload() payload: RequestPayload & { data: CreateStockDto }
    ): Promise<ApiResponseDto<InventoryStock>> {
        try {
            this.logger.log(
                `createOrUpdateStock called with payload: ${JSON.stringify(payload)}`
            );

            const { projectId, data, userId } = payload;

            this.validateProjectId(projectId);
            this.validateData(data, ['variant_id', 'location_id', 'quantity']);

            // Additional validation for quantity
            if (typeof data.quantity !== 'number' || data.quantity < 0) {
                throw new BadRequestException(
                    'Quantity must be a non-negative number'
                );
            }

            const stock = await this.inventoryService.createOrUpdateStock(
                projectId,
                data,
                userId
            );
            return ApiResponseDto.success(
                stock,
                'Stock created or updated successfully'
            );
        } catch (error) {
            this.logger.error(
                `Error in createOrUpdateStock: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    @MessagePattern('crm.inventory.getStockByVariant')
    async getStockByVariant(
        @Payload() payload: { projectId: string; variantId: string }
    ): Promise<ApiResponseDto<any>> {
        try {
            this.logger.log(
                `getStockByVariant called with payload: ${JSON.stringify(payload)}`
            );

            const { projectId, variantId } = payload;

            const stockInfo = await this.inventoryService.getStockByVariant(
                projectId,
                variantId
            );

            return ApiResponseDto.success(
                stockInfo,
                'Variant stock information retrieved successfully'
            );
        } catch (error) {
            this.logger.error(
                `Error in getStockByVariant: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    @MessagePattern('crm.inventory.getStockByLocation')
    async getStockByLocation(
        @Payload()
        payload: RequestPayload & {
            params: { locationId: string };
            query?: { page?: number; limit?: number };
        }
    ): Promise<ApiResponseDto<any>> {
        try {
            this.logger.log(
                `getStockByLocation called with payload: ${JSON.stringify(payload)}`
            );

            const { projectId, userId, params, query } = payload;

            this.validateProjectId(projectId);

            const stockInfo = await this.inventoryService.getStockByLocation(
                projectId,
                userId,
                params.locationId,
                query?.page,
                query?.limit
            );
            return ApiResponseDto.success(
                stockInfo,
                'Location stock information retrieved successfully'
            );
        } catch (error) {
            this.logger.error(
                `Error in getStockByLocation: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    @MessagePattern('crm.inventory.adjustStock')
    async adjustStock(
        @Payload() payload: RequestPayload & { data: AdjustStockDto }
    ): Promise<ApiResponseDto<any>> {
        console.log('payload===', payload);
        try {
            this.logger.log(
                `adjustStock called with payload: ${JSON.stringify(payload)}`
            );

            const { projectId, data, userId } = payload;

            this.validateProjectId(projectId);
            // this.validateData(data, ['variant_id', 'location_Id', 'adjustment']);

            // Additional validation for adjustment
            if (typeof data.adjustment !== 'number') {
                throw new BadRequestException('Adjustment must be a number');
            }

            const result = await this.inventoryService.adjustStock(
                projectId,
                data,
                userId
            );
            return ApiResponseDto.success(
                result,
                'Stock adjusted successfully'
            );
        } catch (error) {
            this.logger.error(
                `Error in adjustStock: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    @MessagePattern('crm.inventory.transferStock')
    async transferStock(
        @Payload() payload: RequestPayload & { data: TransferStockDto }
    ): Promise<ApiResponseDto<any>> {
        try {
            this.logger.log(
                `transferStock called with payload: ${JSON.stringify(payload)}`
            );

            const { projectId, data, userId } = payload;

            this.validateProjectId(projectId);
            this.validateData(data, [
                'variant_id',
                'from_location_id',
                'to_location_id',
                'quantity'
            ]);

            // Additional validation for quantity
            if (typeof data.quantity !== 'number' || data.quantity <= 0) {
                throw new BadRequestException(
                    'Quantity must be a positive number'
                );
            }

            const result = await this.inventoryService.transferStock(
                projectId,
                data,
                userId
            );
            return ApiResponseDto.success(
                result,
                'Stock transferred successfully'
            );
        } catch (error) {
            this.logger.error(
                `Error in transferStock: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    @MessagePattern('crm.inventory.getInventorySummary')
    async getInventorySummary(
        @Payload() payload: RequestPayload
    ): Promise<ApiResponseDto<any>> {
        try {
            this.logger.log(
                `getInventorySummary called with payload: ${JSON.stringify(payload)}`
            );

            const { projectId, userId } = payload;

            this.validateProjectId(projectId);

            const summary = await this.inventoryService.getInventorySummary(
                projectId,
                userId
            );
            return ApiResponseDto.success(
                summary,
                'Inventory summary retrieved successfully'
            );
        } catch (error) {
            this.logger.error(
                `Error in getInventorySummary: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    @MessagePattern('crm.inventory.getStockById')
    async getStockById(
        @Payload() payload: { stockId: string }
    ): Promise<ApiResponseDto<InventoryStock | null>> {
        try {
            this.logger.log(
                `getStockById called with payload: ${JSON.stringify(payload)}`
            );

            const { stockId } = payload;

            if (
                !stockId ||
                typeof stockId !== 'string' ||
                stockId.trim() === ''
            ) {
                throw new BadRequestException(
                    'Missing or invalid stockId parameter'
                );
            }

            const stock = await this.inventoryService.getStockById(stockId);

            if (!stock) {
                return ApiResponseDto.success(null, 'Stock not found');
            }

            return ApiResponseDto.success(
                stock,
                'Stock retrieved successfully'
            );
        } catch (error) {
            this.logger.error(
                `Error in getStockById: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    @MessagePattern('crm.inventory.reserveStockById')
    async reserveStockById(
        @Payload()
        payload: {
            stockId: string;
            quantity: number;
            reason?: string;
        }
    ): Promise<ApiResponseDto<InventoryStock>> {
        try {
            this.logger.log(
                `reserveStockById called with payload: ${JSON.stringify(payload)}`
            );

            const { stockId, quantity, reason } = payload;

            if (
                !stockId ||
                typeof stockId !== 'string' ||
                stockId.trim() === ''
            ) {
                throw new BadRequestException(
                    'Missing or invalid stockId parameter'
                );
            }

            if (typeof quantity !== 'number' || quantity <= 0) {
                throw new BadRequestException(
                    'Quantity must be a positive number'
                );
            }

            const stock = await this.inventoryService.reserveStockById(
                stockId,
                quantity,
                reason
            );

            return ApiResponseDto.success(stock, 'Stock reserved successfully');
        } catch (error) {
            this.logger.error(
                `Error in reserveStockById: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    @MessagePattern('crm.inventory.releaseReservedStock')
    async releaseReservedStock(
        @Payload()
        payload: {
            inventoryStockId: string;
            quantity: number;
            reason?: string;
        }
    ): Promise<ApiResponseDto<InventoryStock>> {
        try {
            this.logger.log(
                `releaseReservedStock called with payload: ${JSON.stringify(payload)}`
            );

            const { inventoryStockId, quantity, reason } = payload;

            if (
                !inventoryStockId ||
                typeof inventoryStockId !== 'string' ||
                inventoryStockId.trim() === ''
            ) {
                throw new BadRequestException(
                    'Missing or invalid inventoryStockId parameter'
                );
            }

            if (typeof quantity !== 'number' || quantity <= 0) {
                throw new BadRequestException(
                    'Quantity must be a positive number'
                );
            }

            const stock = await this.inventoryService.releaseReservedStock(
                inventoryStockId,
                quantity,
                reason
            );

            return ApiResponseDto.success(
                stock,
                'Reserved stock released successfully'
            );
        } catch (error) {
            this.logger.error(
                `Error in releaseReservedStock: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    @MessagePattern('crm.inventory.getAvailableStocksForVariant')
    async getAvailableStocksForVariant(
        @Payload()
        payload: {
            projectId: string;
            variantId: string;
            userId: string;
        }
    ): Promise<ApiResponseDto<any[]>> {
        try {
            this.logger.log(
                `getAvailableStocksForVariant called with payload: ${JSON.stringify(payload)}`
            );

            const { projectId, variantId, userId } = payload;

            this.validateProjectId(projectId);

            if (
                !variantId ||
                typeof variantId !== 'string' ||
                variantId.trim() === ''
            ) {
                throw new BadRequestException(
                    'Missing or invalid variantId parameter'
                );
            }

            if (!userId || userId.trim() === '') {
                throw new BadRequestException(
                    'Missing or invalid variantId parameter'
                );
            }

            const stocks =
                await this.inventoryService.getAvailableStocksForVariant(
                    projectId,
                    userId,
                    variantId
                );

            return ApiResponseDto.success(
                stocks,
                'Available stocks retrieved successfully'
            );
        } catch (error) {
            this.logger.error(
                `Error in getAvailableStocksForVariant: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }
}
