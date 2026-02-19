import { Injectable } from '@nestjs/common';
import { SalesShipping, ISalesShipping } from '../models/sales-shipping.model';
import { CreateSalesShippingDto } from '../dto/create-sales-shipping.dto';
import { UpdateSalesShippingDto } from '../dto/update-sales-shipping.dto';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class SalesShippingService {
    constructor(
        @InjectModel(SalesShipping)
        private readonly salesShippingModel: typeof SalesShipping
    ) {}

    async create(
        dto: CreateSalesShippingDto,
        userId: string,
        projectId: string
    ): Promise<
        ISalesShipping | { success: boolean; message: string; error: string }
    > {
        try {
            const shipping = await this.salesShippingModel.create({
                ...dto,
                userId,
                projectId
            });
            return shipping.toJSON() as ISalesShipping;
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to create sales shipping',
                error: 'Creation Error'
            };
        }
    }

    async findAll(
        projectId: string,
        userId: string
    ): Promise<
        ISalesShipping[] | { success: boolean; message: string; error: string }
    > {
        try {
            const shippings = await this.salesShippingModel.findAll({
                where: { projectId, userId }
            });
            return shippings.map((s) => s.toJSON() as ISalesShipping);
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to fetch sales shipping',
                error: 'Fetch Error'
            };
        }
    }

    async findOne(
        id: string,
        projectId: string,
        userId: string
    ): Promise<
        | ISalesShipping
        | null
        | { success: boolean; message: string; error: string }
    > {
        try {
            const shipping = await this.salesShippingModel.findOne({
                where: { id, projectId, userId }
            });
            return shipping ? (shipping.toJSON() as ISalesShipping) : null;
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to fetch sales shipping',
                error: 'Fetch Error'
            };
        }
    }

    async update(
        id: string,
        dto: UpdateSalesShippingDto,
        projectId: string,
        userId: string
    ): Promise<
        | [number, SalesShipping[]]
        | { success: boolean; message: string; error: string }
    > {
        try {
            return await this.salesShippingModel.update(dto, {
                where: { id, projectId, userId },
                returning: true
            });
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to update sales shipping',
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
            return await this.salesShippingModel.destroy({
                where: { id, projectId, userId }
            });
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to delete sales shipping',
                error: 'Delete Error'
            };
        }
    }
}
