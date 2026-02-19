import { Injectable } from '@nestjs/common';
import { SalesTax, ISalesTax } from '../models/sales-tax.model';
import { CreateSalesTaxDto } from '../dto/create-sales-tax.dto';
import { UpdateSalesTaxDto } from '../dto/update-sales-tax.dto';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class SalesTaxService {
    constructor(
        @InjectModel(SalesTax)
        private readonly salesTaxModel: typeof SalesTax
    ) {}

    async create(
        dto: CreateSalesTaxDto,
        userId: string,
        projectId: string
    ): Promise<
        ISalesTax | { success: boolean; message: string; error: string }
    > {
        try {
            const tax = await this.salesTaxModel.create({
                ...dto,
                userId,
                projectId
            });
            return tax.toJSON() as ISalesTax;
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to create sales tax',
                error: 'Creation Error'
            };
        }
    }

    async findAll(
        projectId: string,
        userId: string
    ): Promise<
        ISalesTax[] | { success: boolean; message: string; error: string }
    > {
        try {
            const taxes = await this.salesTaxModel.findAll({
                where: { projectId, userId }
            });
            return taxes.map((t) => t.toJSON() as ISalesTax);
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to fetch sales tax',
                error: 'Fetch Error'
            };
        }
    }

    async findOne(
        id: string,
        projectId: string,
        userId: string
    ): Promise<
        ISalesTax | null | { success: boolean; message: string; error: string }
    > {
        try {
            const tax = await this.salesTaxModel.findOne({
                where: { id, projectId, userId }
            });
            return tax ? (tax.toJSON() as ISalesTax) : null;
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to fetch sales tax',
                error: 'Fetch Error'
            };
        }
    }

    async update(
        id: string,
        dto: UpdateSalesTaxDto,
        projectId: string,
        userId: string
    ): Promise<
        | [number, SalesTax[]]
        | { success: boolean; message: string; error: string }
    > {
        try {
            return await this.salesTaxModel.update(dto, {
                where: { id, projectId, userId },
                returning: true
            });
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to update sales tax',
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
            return await this.salesTaxModel.destroy({
                where: { id, projectId, userId }
            });
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to delete sales tax',
                error: 'Delete Error'
            };
        }
    }
}
