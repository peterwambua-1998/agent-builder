import { Injectable } from '@nestjs/common';
import { PODiscount, IPODiscount } from '../models/po-discount.model';
import { CreatePODiscountDto } from '../dto/create-po-discount.dto';
import { UpdatePODiscountDto } from '../dto/update-po-discount.dto';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class PODiscountService {
    constructor(
        @InjectModel(PODiscount)
        private readonly poDiscountModel: typeof PODiscount
    ) {}

    async create(
        dto: CreatePODiscountDto,
        userId: string,
        projectId: string
    ): Promise<
        IPODiscount | { success: boolean; message: string; error: string }
    > {
        try {
            const discount = await this.poDiscountModel.create({
                ...dto,
                userId,
                projectId
            });
            return discount.toJSON() as IPODiscount;
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to create PO discount',
                error: 'Creation Error'
            };
        }
    }

    async findAll(
        projectId: string,
        userId: string
    ): Promise<
        IPODiscount[] | { success: boolean; message: string; error: string }
    > {
        try {
            const discounts = await this.poDiscountModel.findAll({
                where: { projectId, userId }
            });
            return discounts.map((d) => d.toJSON() as IPODiscount);
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to fetch PO discount',
                error: 'Fetch Error'
            };
        }
    }

    async findOne(
        id: string,
        projectId: string,
        userId: string
    ): Promise<
        | IPODiscount
        | null
        | { success: boolean; message: string; error: string }
    > {
        try {
            const discount = await this.poDiscountModel.findOne({
                where: { id, projectId, userId }
            });
            return discount ? (discount.toJSON() as IPODiscount) : null;
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to fetch PO discount',
                error: 'Fetch Error'
            };
        }
    }

    async update(
        id: string,
        dto: UpdatePODiscountDto,
        projectId: string,
        userId: string
    ): Promise<
        | [number, PODiscount[]]
        | { success: boolean; message: string; error: string }
    > {
        try {
            return await this.poDiscountModel.update(dto, {
                where: { id, projectId, userId },
                returning: true
            });
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to update PO discount',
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
            return await this.poDiscountModel.destroy({
                where: { id, projectId, userId }
            });
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to delete PO discount',
                error: 'Delete Error'
            };
        }
    }
}
