import { Injectable } from '@nestjs/common';
import { SalesDiscount, ISalesDiscount } from '../models/sales-discount.model';
import { CreateSalesDiscountDto } from '../dto/create-sales-discount.dto';
import { UpdateSalesDiscountDto } from '../dto/update-sales-discount.dto';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class SalesDiscountService {
    constructor(
        @InjectModel(SalesDiscount)
        private readonly salesDiscountModel: typeof SalesDiscount
    ) {}

    async create(
        dto: CreateSalesDiscountDto,
        userId: string,
        projectId: string
    ): Promise<
        ISalesDiscount | { success: boolean; message: string; error: string }
    > {
        try {
            const discount = await this.salesDiscountModel.create({
                ...dto,
                userId,
                projectId
            });
            return discount.toJSON() as ISalesDiscount;
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to create sales discount',
                error: 'Creation Error'
            };
        }
    }

    async findAll(
        projectId: string,
        userId: string
    ): Promise<
        ISalesDiscount[] | { success: boolean; message: string; error: string }
    > {
        try {
            const discounts = await this.salesDiscountModel.findAll({
                where: { projectId, userId }
            });
            return discounts.map((d) => d.toJSON() as ISalesDiscount);
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to fetch sales discount',
                error: 'Fetch Error'
            };
        }
    }

    async findOne(
        id: string,
        projectId: string,
        userId: string
    ): Promise<
        | ISalesDiscount
        | null
        | { success: boolean; message: string; error: string }
    > {
        try {
            const discount = await this.salesDiscountModel.findOne({
                where: { id, projectId, userId }
            });
            return discount ? (discount.toJSON() as ISalesDiscount) : null;
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to fetch sales discount',
                error: 'Fetch Error'
            };
        }
    }

    async update(
        id: string,
        dto: UpdateSalesDiscountDto,
        projectId: string,
        userId: string
    ): Promise<
        | [number, SalesDiscount[]]
        | { success: boolean; message: string; error: string }
    > {
        try {
            return await this.salesDiscountModel.update(dto, {
                where: { id, projectId, userId },
                returning: true
            });
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to update sales discount',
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
            return await this.salesDiscountModel.destroy({
                where: { id, projectId, userId }
            });
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to delete sales discount',
                error: 'Delete Error'
            };
        }
    }
}
