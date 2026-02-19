import { Injectable } from '@nestjs/common';
import { Model } from 'sequelize-typescript';
import { POTax, IPOTax } from '../models/po-tax.model';
import { CreatePOTaxDto } from '../dto/create-po-tax.dto';
import { UpdatePOTaxDto } from '../dto/update-po-tax.dto';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class POTaxService {
    constructor(
        @InjectModel(POTax)
        private readonly poTaxModel: typeof POTax
    ) {}

    async create(
        dto: CreatePOTaxDto,
        userId: string,
        projectId: string
    ): Promise<IPOTax | { success: boolean; message: string; error: string }> {
        try {
            const tax = await this.poTaxModel.create({
                ...dto,
                userId,
                projectId
            });
            return tax.toJSON() as IPOTax;
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to create PO tax',
                error: 'Creation Error'
            };
        }
    }

    async findAll(
        projectId: string,
        userId: string
    ): Promise<
        IPOTax[] | { success: boolean; message: string; error: string }
    > {
        try {
            const taxes = await this.poTaxModel.findAll({
                where: { projectId, userId }
            });
            return taxes.map((t) => t.toJSON() as IPOTax);
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to fetch PO tax',
                error: 'Fetch Error'
            };
        }
    }

    async findOne(
        id: string,
        projectId: string,
        userId: string
    ): Promise<
        IPOTax | null | { success: boolean; message: string; error: string }
    > {
        try {
            const tax = await this.poTaxModel.findOne({
                where: { id, projectId, userId }
            });
            return tax ? (tax.toJSON() as IPOTax) : null;
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to fetch PO tax',
                error: 'Fetch Error'
            };
        }
    }

    async update(
        id: string,
        dto: UpdatePOTaxDto,
        projectId: string,
        userId: string
    ): Promise<
        [number, POTax[]] | { success: boolean; message: string; error: string }
    > {
        try {
            return await this.poTaxModel.update(dto, {
                where: { id, projectId, userId },
                returning: true
            });
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to update PO tax',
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
            return await this.poTaxModel.destroy({
                where: { id, projectId, userId }
            });
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to delete PO tax',
                error: 'Delete Error'
            };
        }
    }
}
