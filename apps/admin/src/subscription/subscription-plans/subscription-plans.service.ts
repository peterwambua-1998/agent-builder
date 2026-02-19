import { Injectable } from '@nestjs/common';
import { SubscriptionPlan } from './models/subscription-plan.model';
import { PlanFeatureValue } from '../plan-features/models/plan-feature-value.model';
import { PlanFeature } from '../plan-features/models/plan-feature.model';
import type { CreateSubscriptionPlanDto } from './dto/create-subscription-plan.dto';
import type { UpdateSubscriptionPlanDto } from './dto/update-subscription-plan.dto';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class SubscriptionPlansService {
    constructor(
        @InjectModel(SubscriptionPlan)
        private readonly subscriptionPlanModel: typeof SubscriptionPlan
    ) {}

    async create(
        createSubscriptionPlanDto: CreateSubscriptionPlanDto,
        userId: string
    ): Promise<SubscriptionPlan> {
        // Remove userId from DTO if it exists to avoid conflicts
        const { userId: dtoUserId, ...planData } = createSubscriptionPlanDto;

        return this.subscriptionPlanModel.create({
            ...planData,
            userId // Use the userId parameter passed to the method
        });
    }

    async findAll(
        page = 1,
        limit = 10,
        userId: string | undefined
    ): Promise<{ data: SubscriptionPlan[]; total: number }> {
        const offset = (page - 1) * limit;
        const whereClause: any = {};

        // Filter by userId if provided
        if (userId) {
            whereClause.userId = userId;
        }

        const { count, rows } =
            await this.subscriptionPlanModel.findAndCountAll({
                where: whereClause,
                offset,
                limit,
                include: [
                    {
                        model: PlanFeatureValue,
                        as: 'feature_values',
                        include: [{ model: PlanFeature, as: 'feature' }]
                    }
                ],
                order: [['createdAt', 'DESC']]
            });

        return { data: rows, total: count };
    }

    async findByActive(
        active: boolean,
        userId: string | undefined
    ): Promise<SubscriptionPlan[]> {
        const whereClause: any = { is_active: active };

        // Filter by userId if provided
        if (userId) {
            whereClause.userId = userId;
        }

        return this.subscriptionPlanModel.findAll({
            where: whereClause,
            include: [
                {
                    model: PlanFeatureValue,
                    as: 'feature_values',
                    include: [{ model: PlanFeature, as: 'feature' }]
                }
            ],
            order: [['price_monthly', 'ASC']]
        });
    }

    async findOne(
        id: number,
        userId: string | undefined
    ): Promise<SubscriptionPlan | null> {
        const whereClause: any = { id };

        // Filter by userId if provided
        if (userId) {
            whereClause.userId = userId;
        }

        return this.subscriptionPlanModel.findOne({
            where: whereClause,
            include: [
                {
                    model: PlanFeatureValue,
                    as: 'feature_values',
                    include: [{ model: PlanFeature, as: 'feature' }]
                }
            ]
        });
    }

    async update(
        id: number,
        updateSubscriptionPlanDto: UpdateSubscriptionPlanDto,
        userId: string
    ): Promise<SubscriptionPlan | null> {
        // Remove userId from DTO if it exists to avoid conflicts
        const { userId: dtoUserId, ...updateData } = updateSubscriptionPlanDto;

        const [affectedCount] = await this.subscriptionPlanModel.update(
            updateData,
            {
                where: { id, userId } // Ensure user can only update their own plans
            }
        );

        if (affectedCount === 0) {
            return null;
        }

        return this.findOne(id, userId);
    }

    async remove(id: number, userId: string): Promise<boolean> {
        // Soft delete by setting is_active to false
        const [affectedCount] = await this.subscriptionPlanModel.update(
            { is_active: false },
            { where: { id, userId } } // Ensure user can only deactivate their own plans
        );
        return affectedCount > 0;
    }
}
