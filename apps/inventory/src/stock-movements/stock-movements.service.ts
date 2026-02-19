import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { StockMovement } from './models/stock-movement.model';
import { Op } from 'sequelize';
import type { Transaction } from 'sequelize';

@Injectable()
export class StockMovementsService {
    constructor(
        @InjectModel(StockMovement)
        private movementModel: typeof StockMovement
    ) {}

    async create(
        data: Partial<StockMovement>,
        transaction?: Transaction
    ): Promise<StockMovement> {
        return this.movementModel.create(data, { transaction });
    }

    async findAll(
        projectId: string,
        userId: string,
        options: {
            variant_id?: string;
            reference_type?: string;
            start_date?: Date;
            end_date?: Date;
            page?: number;
            limit?: number;
        }
    ): Promise<{
        total: number;
        pages: number;
        current_page: number;
        movements: StockMovement[];
    }> {
        const {
            variant_id,
            reference_type,
            start_date,
            end_date,
            page = 1,
            limit = 10
        } = options;
        const offset = (page - 1) * limit;

        // Build filter conditions
        const where: any = { projectId, userId };

        if (variant_id) where.variant_id = variant_id;
        if (reference_type) where.reference_type = reference_type;

        // Date range filter
        if (start_date || end_date) {
            where.createdAt = {};
            if (start_date) where.createdAt[Op.gte] = start_date;
            if (end_date) where.createdAt[Op.lte] = end_date;
        }

        const { count, rows } = await this.movementModel.findAndCountAll({
            where,
            limit: Number.parseInt(limit.toString()),
            offset: Number.parseInt(offset.toString()),
            order: [['createdAt', 'DESC']]
        });

        return {
            total: count,
            pages: Math.ceil(count / limit),
            current_page: Number.parseInt(page.toString()),
            movements: rows
        };
    }
}
