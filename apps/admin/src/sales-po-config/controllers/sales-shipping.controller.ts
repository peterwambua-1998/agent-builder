import { Controller, UsePipes, ValidationPipe } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';
import { SalesShippingService } from '../services/sales-shipping.service';
import { CreateSalesShippingDto } from '../dto/create-sales-shipping.dto';
import { UpdateSalesShippingDto } from '../dto/update-sales-shipping.dto';
import { ISalesShipping } from '../models/sales-shipping.model';

@Controller()
export class SalesShippingController {
    constructor(private readonly salesShippingService: SalesShippingService) {}

    @MessagePattern('sales.shipping.create')
    @UsePipes(new ValidationPipe({ transform: true }))
    async create(
        payload: CreateSalesShippingDto & { userId: string; projectId: string }
    ): Promise<
        ISalesShipping | { success: boolean; message: string; error: string }
    > {
        if (!payload.userId || !payload.projectId) {
            return {
                success: false,
                message: 'userId and projectId are required',
                error: 'Invalid payload'
            };
        }
        const { userId, projectId, ...dto } = payload;
        return this.salesShippingService.create(dto, userId, projectId);
    }

    @MessagePattern('sales.shipping.findAll')
    async findAll(payload: {
        projectId: string;
        userId: string;
    }): Promise<
        ISalesShipping[] | { success: boolean; message: string; error: string }
    > {
        if (!payload.userId || !payload.projectId) {
            return {
                success: false,
                message: 'userId and projectId are required',
                error: 'Invalid payload'
            };
        }
        return this.salesShippingService.findAll(
            payload.projectId,
            payload.userId
        );
    }

    @MessagePattern('sales.shipping.findOne')
    async findOne(payload: {
        id: string;
        projectId: string;
        userId: string;
    }): Promise<
        | ISalesShipping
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
        return this.salesShippingService.findOne(
            payload.id,
            payload.projectId,
            payload.userId
        );
    }

    @MessagePattern('sales.shipping.update')
    @UsePipes(new ValidationPipe({ transform: true }))
    async update(
        payload: UpdateSalesShippingDto & {
            id: string;
            userId: string;
            projectId: string;
        }
    ): Promise<
        ISalesShipping | { success: boolean; message: string; error: string }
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
            const [numberOfAffectedRows, updatedShippings]: any =
                await this.salesShippingService.update(
                    id,
                    dto,
                    projectId,
                    userId
                );
            if (numberOfAffectedRows === 0) {
                return {
                    success: false,
                    message: 'Shipping not found or not updated',
                    error: 'Not Found'
                };
            }
            return updatedShippings[0].toJSON() as ISalesShipping;
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to update shipping',
                error: 'Update Error'
            };
        }
    }

    @MessagePattern('sales.shipping.delete')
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
        return this.salesShippingService.delete(
            payload.id,
            payload.projectId,
            payload.userId
        );
    }
}
