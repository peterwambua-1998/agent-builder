import { Controller, UsePipes, ValidationPipe } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';
import { SalesTaxService } from '../services/sales-tax.service';
import { CreateSalesTaxDto } from '../dto/create-sales-tax.dto';
import { UpdateSalesTaxDto } from '../dto/update-sales-tax.dto';
import { ISalesTax } from '../models/sales-tax.model';

@Controller()
export class SalesTaxController {
    constructor(private readonly salesTaxService: SalesTaxService) {}

    @MessagePattern('sales.tax.create')
    @UsePipes(new ValidationPipe({ transform: true }))
    async create(
        payload: CreateSalesTaxDto & { userId: string; projectId: string }
    ): Promise<
        ISalesTax | { success: boolean; message: string; error: string }
    > {
        if (!payload.userId || !payload.projectId) {
            return {
                success: false,
                message: 'userId and projectId are required',
                error: 'Invalid payload'
            };
        }
        const { userId, projectId, ...dto } = payload;
        return this.salesTaxService.create(dto, userId, projectId);
    }

    @MessagePattern('sales.tax.findAll')
    async findAll(payload: {
        projectId: string;
        userId: string;
    }): Promise<
        ISalesTax[] | { success: boolean; message: string; error: string }
    > {
        if (!payload.userId || !payload.projectId) {
            return {
                success: false,
                message: 'userId and projectId are required',
                error: 'Invalid payload'
            };
        }
        return this.salesTaxService.findAll(payload.projectId, payload.userId);
    }

    @MessagePattern('sales.tax.findOne')
    async findOne(payload: {
        id: string;
        projectId: string;
        userId: string;
    }): Promise<
        ISalesTax | null | { success: boolean; message: string; error: string }
    > {
        if (!payload.id || !payload.userId || !payload.projectId) {
            return {
                success: false,
                message: 'id, userId, and projectId are required',
                error: 'Invalid payload'
            };
        }
        return this.salesTaxService.findOne(
            payload.id,
            payload.projectId,
            payload.userId
        );
    }

    @MessagePattern('sales.tax.update')
    @UsePipes(new ValidationPipe({ transform: true }))
    async update(
        payload: UpdateSalesTaxDto & {
            id: string;
            userId: string;
            projectId: string;
        }
    ): Promise<
        ISalesTax | { success: boolean; message: string; error: string }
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
            const [numberOfAffectedRows, updatedTaxes]: any =
                await this.salesTaxService.update(id, dto, projectId, userId);
            if (numberOfAffectedRows === 0) {
                return {
                    success: false,
                    message: 'Tax not found or not updated',
                    error: 'Not Found'
                };
            }
            return updatedTaxes[0].toJSON() as ISalesTax;
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to update tax',
                error: 'Update Error'
            };
        }
    }

    @MessagePattern('sales.tax.delete')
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
        return this.salesTaxService.delete(
            payload.id,
            payload.projectId,
            payload.userId
        );
    }
}
