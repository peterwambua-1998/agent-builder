import { Controller, UsePipes, ValidationPipe } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';
import { PODiscountService } from '../services/po-discount.service';
import { CreatePODiscountDto } from '../dto/create-po-discount.dto';
import { UpdatePODiscountDto } from '../dto/update-po-discount.dto';
import { IPODiscount } from '../models/po-discount.model';

@Controller()
export class PODiscountController {
    constructor(private readonly poDiscountService: PODiscountService) {}

    @MessagePattern('po.discount.create')
    @UsePipes(new ValidationPipe({ transform: true }))
    async create(
        payload: CreatePODiscountDto & { userId: string; projectId: string }
    ): Promise<
        IPODiscount | { success: boolean; message: string; error: string }
    > {
        if (!payload.userId || !payload.projectId) {
            return {
                success: false,
                message: 'userId and projectId are required',
                error: 'Invalid payload'
            };
        }
        const { userId, projectId, ...dto } = payload;
        return this.poDiscountService.create(dto, userId, projectId);
    }

    @MessagePattern('po.discount.findAll')
    async findAll(payload: {
        projectId: string;
        userId: string;
    }): Promise<
        IPODiscount[] | { success: boolean; message: string; error: string }
    > {
        if (!payload.userId || !payload.projectId) {
            return {
                success: false,
                message: 'userId and projectId are required',
                error: 'Invalid payload'
            };
        }
        return this.poDiscountService.findAll(
            payload.projectId,
            payload.userId
        );
    }

    @MessagePattern('po.discount.findOne')
    async findOne(payload: {
        id: string;
        projectId: string;
        userId: string;
    }): Promise<
        | IPODiscount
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
        return this.poDiscountService.findOne(
            payload.id,
            payload.projectId,
            payload.userId
        );
    }

    @MessagePattern('po.discount.update')
    @UsePipes(new ValidationPipe({ transform: true }))
    async update(
        payload: UpdatePODiscountDto & {
            id: string;
            userId: string;
            projectId: string;
        }
    ): Promise<
        IPODiscount | { success: boolean; message: string; error: string }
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
                await this.poDiscountService.update(id, dto, projectId, userId);
            if (numberOfAffectedRows === 0) {
                return {
                    success: false,
                    message: 'Discount not found or not updated',
                    error: 'Not Found'
                };
            }
            return updatedDiscounts[0].toJSON() as IPODiscount;
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to update discount',
                error: 'Update Error'
            };
        }
    }

    @MessagePattern('po.discount.delete')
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
        return this.poDiscountService.delete(
            payload.id,
            payload.projectId,
            payload.userId
        );
    }
}
