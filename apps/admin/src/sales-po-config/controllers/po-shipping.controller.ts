import { Controller, UsePipes, ValidationPipe } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';
import { POShippingService } from '../services/po-shipping.service';
import { CreatePOShippingDto } from '../dto/create-po-shipping.dto';
import { UpdatePOShippingDto } from '../dto/update-po-shipping.dto';
import { IPOShipping } from '../models/po-shipping.model';

@Controller()
export class POShippingController {
    constructor(private readonly poShippingService: POShippingService) {}

    @MessagePattern('po.shipping.create')
    @UsePipes(new ValidationPipe({ transform: true }))
    async create(
        payload: CreatePOShippingDto & { userId: string; projectId: string }
    ): Promise<
        IPOShipping | { success: boolean; message: string; error: string }
    > {
        if (!payload.userId || !payload.projectId) {
            return {
                success: false,
                message: 'userId and projectId are required',
                error: 'Invalid payload'
            };
        }
        const { userId, projectId, ...dto } = payload;
        return this.poShippingService.create(dto, userId, projectId);
    }

    @MessagePattern('po.shipping.findAll')
    async findAll(payload: {
        projectId: string;
        userId: string;
    }): Promise<
        IPOShipping[] | { success: boolean; message: string; error: string }
    > {
        if (!payload.userId || !payload.projectId) {
            return {
                success: false,
                message: 'userId and projectId are required',
                error: 'Invalid payload'
            };
        }
        return this.poShippingService.findAll(
            payload.projectId,
            payload.userId
        );
    }

    @MessagePattern('po.shipping.findOne')
    async findOne(payload: {
        id: string;
        projectId: string;
        userId: string;
    }): Promise<
        | IPOShipping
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
        return this.poShippingService.findOne(
            payload.id,
            payload.projectId,
            payload.userId
        );
    }

    @MessagePattern('po.shipping.update')
    @UsePipes(new ValidationPipe({ transform: true }))
    async update(
        payload: UpdatePOShippingDto & {
            id: string;
            userId: string;
            projectId: string;
        }
    ): Promise<
        IPOShipping | { success: boolean; message: string; error: string }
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
                await this.poShippingService.update(id, dto, projectId, userId);
            if (numberOfAffectedRows === 0) {
                return {
                    success: false,
                    message: 'Shipping not found or not updated',
                    error: 'Not Found'
                };
            }
            return updatedShippings[0].toJSON() as IPOShipping;
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to update shipping',
                error: 'Update Error'
            };
        }
    }

    @MessagePattern('po.shipping.delete')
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
        return this.poShippingService.delete(
            payload.id,
            payload.projectId,
            payload.userId
        );
    }
}
