import { Injectable } from '@nestjs/common';
import { POShipping, IPOShipping } from '../models/po-shipping.model';
import { CreatePOShippingDto } from '../dto/create-po-shipping.dto';
import { UpdatePOShippingDto } from '../dto/update-po-shipping.dto';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class POShippingService {
    constructor(
        @InjectModel(POShipping)
        private readonly poShippingModel: typeof POShipping
    ) {}
    async create(
        dto: CreatePOShippingDto,
        userId: string,
        projectId: string
    ): Promise<
        IPOShipping | { success: boolean; message: string; error: string }
    > {
        try {
            const shipping = await this.poShippingModel.create({
                ...dto,
                userId,
                projectId
            });
            return shipping.toJSON() as IPOShipping;
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to create PO shipping',
                error: 'Creation Error'
            };
        }
    }

    async findAll(
        projectId: string,
        userId: string
    ): Promise<
        IPOShipping[] | { success: boolean; message: string; error: string }
    > {
        try {
            const shippings = await this.poShippingModel.findAll({
                where: { projectId, userId }
            });
            return shippings.map((s) => s.toJSON() as IPOShipping);
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to fetch PO shipping',
                error: 'Fetch Error'
            };
        }
    }

    async findOne(
        id: string,
        projectId: string,
        userId: string
    ): Promise<
        | IPOShipping
        | null
        | { success: boolean; message: string; error: string }
    > {
        try {
            const shipping = await this.poShippingModel.findOne({
                where: { id, projectId, userId }
            });
            return shipping ? (shipping.toJSON() as IPOShipping) : null;
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to fetch PO shipping',
                error: 'Fetch Error'
            };
        }
    }

    async update(
        id: string,
        dto: UpdatePOShippingDto,
        projectId: string,
        userId: string
    ): Promise<
        | [number, POShipping[]]
        | { success: boolean; message: string; error: string }
    > {
        try {
            return await this.poShippingModel.update(dto, {
                where: { id, projectId, userId },
                returning: true
            });
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to update PO shipping',
                error: 'Update Error'
            };
        }
    }

    async delete(
        id: string,
        projectId: string,
        userId: string
    ): Promise<number | { success: boolean; message: string; error: string }> {
        try {
            return await this.poShippingModel.destroy({
                where: { id, projectId, userId }
            });
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to delete PO shipping',
                error: 'Delete Error'
            };
        }
    }
}
