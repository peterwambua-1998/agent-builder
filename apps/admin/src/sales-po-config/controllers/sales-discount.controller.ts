import { Controller, UsePipes, ValidationPipe } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';
import { SalesDiscountService } from '../services/sales-discount.service';
import { CreateSalesDiscountDto } from '../dto/create-sales-discount.dto';
import { UpdateSalesDiscountDto } from '../dto/update-sales-discount.dto';
import { ISalesDiscount } from '../models/sales-discount.model';

@Controller()
export class SalesDiscountController {
    constructor(private readonly salesDiscountService: SalesDiscountService) {}

    @MessagePattern('sales.discount.create')
    @UsePipes(new ValidationPipe({ transform: true }))
    async create(
        payload: CreateSalesDiscountDto & { userId: string; projectId: string }
    ): Promise<
        ISalesDiscount | { success: boolean; message: string; error: string }
    > {
        if (!payload.userId || !payload.projectId) {
            return {
                success: false,
                message: 'userId and projectId are required',
                error: 'Invalid payload'
            };
        }
        const { userId, projectId, ...dto } = payload;
        return this.salesDiscountService.create(dto, userId, projectId);
    }

    @MessagePattern('sales.discount.findAll')
    async findAll(payload: {
        projectId: string;
        userId: string;
    }): Promise<
        ISalesDiscount[] | { success: boolean; message: string; error: string }
    > {
        if (!payload.userId || !payload.projectId) {
            return {
                success: false,
                message: 'userId and projectId are required',
                error: 'Invalid payload'
            };
        }
        return this.salesDiscountService.findAll(
            payload.projectId,
            payload.userId
        );
    }

    @MessagePattern('sales.discount.findOne')
    async findOne(payload: {
        id: string;
        projectId: string;
        userId: string;
    }): Promise<
        | ISalesDiscount
        | null
        | { success: boolean; message: string; error: string }
    > {
        if (!payload.id || !payload.userId || !payload.projectId) {
            return {
                success: false,
                message: 'id, userId, and projectId are required',
                error: 'Invalid payload'
            };
        }
        return this.salesDiscountService.findOne(
            payload.id,
            payload.projectId,
            payload.userId
        );
    }

    @MessagePattern('sales.discount.update')
    @UsePipes(new ValidationPipe({ transform: true }))
    async update(
        payload: UpdateSalesDiscountDto & {
            id: string;
            userId: string;
            projectId: string;
        }
    ): Promise<
        ISalesDiscount | { success: boolean; message: string; error: string }
    > {
        if (!payload.id || !payload.userId || !payload.projectId) {
            return {
                success: false,
                message: 'id, userId, and projectId are required',
                error: 'Invalid payload'
            };
        }
        const { id, userId, projectId, ...dto } = payload;
        try {
            const [numberOfAffectedRows, updatedDiscounts]: any =
                await this.salesDiscountService.update(
                    id,
                    dto,
                    projectId,
                    userId
                );
            if (numberOfAffectedRows === 0) {
                return {
                    success: false,
                    message: 'Discount not found or not updated',
                    error: 'Not Found'
                };
            }
            return updatedDiscounts[0].toJSON() as ISalesDiscount;
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to update discount',
                error: 'Update Error'
            };
        }
    }

    @MessagePattern('sales.discount.delete')
    async delete(payload: {
        id: string;
        projectId: string;
        userId: string;
    }): Promise<number | { success: boolean; message: string; error: string }> {
        if (!payload.id || !payload.userId || !payload.projectId) {
            return {
                success: false,
                message: 'id, userId, and projectId are required',
                error: 'Invalid payload'
            };
        }
        return this.salesDiscountService.delete(
            payload.id,
            payload.projectId,
            payload.userId
        );
    }
}
