import { Controller, UsePipes, ValidationPipe } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';
import { POTaxService } from '../services/po-tax.service';
import { CreatePOTaxDto } from '../dto/create-po-tax.dto';
import { UpdatePOTaxDto } from '../dto/update-po-tax.dto';
import { IPOTax } from '../models/po-tax.model';

@Controller()
export class POTaxController {
    constructor(private readonly poTaxService: POTaxService) {}

    @MessagePattern('po.tax.create')
    @UsePipes(new ValidationPipe({ transform: true }))
    async create(
        payload: CreatePOTaxDto & { userId: string; projectId: string }
    ): Promise<IPOTax | { success: boolean; message: string; error: string }> {
        if (!payload.userId || !payload.projectId) {
            return {
                success: false,
                message: 'userId and projectId are required',
                error: 'Invalid payload'
            };
        }
        const { userId, projectId, ...dto } = payload;
        return this.poTaxService.create(dto, userId, projectId);
    }

    @MessagePattern('po.tax.findAll')
    async findAll(payload: {
        projectId: string;
        userId: string;
    }): Promise<
        IPOTax[] | { success: boolean; message: string; error: string }
    > {
        if (!payload.userId || !payload.projectId) {
            return {
                success: false,
                message: 'userId and projectId are required',
                error: 'Invalid payload'
            };
        }
        return this.poTaxService.findAll(payload.projectId, payload.userId);
    }

    @MessagePattern('po.tax.findOne')
    async findOne(payload: {
        id: string;
        projectId: string;
        userId: string;
    }): Promise<
        IPOTax | null | { success: boolean; message: string; error: string }
    > {
        if (!payload.id || !payload.userId || !payload.projectId) {
            return {
                success: false,
                message: 'id, userId, and projectId are required',
                error: 'Invalid payload'
            };
        }
        return this.poTaxService.findOne(
            payload.id,
            payload.projectId,
            payload.userId
        );
    }

    @MessagePattern('po.tax.update')
    @UsePipes(new ValidationPipe({ transform: true }))
    async update(
        payload: UpdatePOTaxDto & {
            id: string;
            userId: string;
            projectId: string;
        }
    ): Promise<IPOTax | { success: boolean; message: string; error: string }> {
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
                await this.poTaxService.update(id, dto, projectId, userId);
            if (numberOfAffectedRows === 0) {
                return {
                    success: false,
                    message: 'Tax not found or not updated',
                    error: 'Not Found'
                };
            }
            return updatedTaxes[0].toJSON() as IPOTax;
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to update tax',
                error: 'Update Error'
            };
        }
    }

    @MessagePattern('po.tax.delete')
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
        return this.poTaxService.delete(
            payload.id,
            payload.projectId,
            payload.userId
        );
    }
}
