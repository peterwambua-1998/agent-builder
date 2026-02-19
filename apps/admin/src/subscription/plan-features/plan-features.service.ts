import { Injectable } from '@nestjs/common';
import { PlanFeature } from './models/plan-feature.model';
import { PlanFeatureValue } from './models/plan-feature-value.model';
import type { CreatePlanFeatureDto } from './dto/create-plan-feature.dto';
import type { UpdatePlanFeatureDto } from './dto/update-plan-feature.dto';
import type { CreatePlanFeatureValueDto } from './dto/create-plan-feature-value.dto';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class PlanFeaturesService {
    constructor(
        @InjectModel(PlanFeature)
        private readonly planFeatureModel: typeof PlanFeature,

        @InjectModel(PlanFeatureValue)
        private readonly planFeatureValueModel: typeof PlanFeatureValue
    ) {}

    // Plan Features CRUD
    async createFeature(
        createPlanFeatureDto: CreatePlanFeatureDto,
        userId: string
    ): Promise<PlanFeature> {
        return this.planFeatureModel.create({
            ...createPlanFeatureDto,
            created_by_user_id: userId
        } as any);
    }

    async findAllFeatures(userId: string | undefined): Promise<PlanFeature[]> {
        const whereClause: any = {};
        // if (userId) {
        //   whereClause.created_by_user_id = userId;
        // }
        return this.planFeatureModel.findAll({
            where: whereClause,
            order: [['name', 'ASC']]
        });
    }

    async findOneFeature(
        id: number,
        userId: string | undefined
    ): Promise<PlanFeature | null> {
        const whereClause: any = { id };
        // if (userId) {
        //   whereClause.created_by_user_id = userId;
        // }
        return this.planFeatureModel.findByPk(id);
    }

    async updateFeature(
        id: number,
        updatePlanFeatureDto: UpdatePlanFeatureDto,
        userId: string
    ): Promise<PlanFeature | null> {
        const [affectedCount] = await this.planFeatureModel.update(
            updatePlanFeatureDto,
            {
                where: { id }
            }
        );
        if (affectedCount === 0) {
            return null;
        }
        return this.findOneFeature(id, userId);
    }

    // Plan Feature Values CRUD
    async createFeatureValue(
        createPlanFeatureValueDto: CreatePlanFeatureValueDto,
        userId: string
    ): Promise<PlanFeatureValue> {
        return this.planFeatureValueModel.create({
            ...createPlanFeatureValueDto,
            created_by_user_id: userId
        } as any);
    }

    async findFeatureValuesByPlan(
        planId: number,
        userId: string | undefined
    ): Promise<PlanFeatureValue[]> {
        const whereClause: any = { plan_id: planId };
        // if (userId) {
        //   whereClause.created_by_user_id = userId;
        // }
        return this.planFeatureValueModel.findAll({
            where: whereClause,
            include: [{ model: PlanFeature, as: 'feature' }]
        });
    }

    async updateFeatureValue(
        planId: number,
        featureId: number,
        updateData: Partial<CreatePlanFeatureValueDto>,
        userId: string
    ): Promise<PlanFeatureValue | null> {
        const [affectedCount] = await this.planFeatureValueModel.update(
            updateData as any,
            {
                where: { plan_id: planId, feature_id: featureId }
            }
        );
        if (affectedCount === 0) {
            return null;
        }
        return this.planFeatureValueModel.findOne({
            where: { plan_id: planId, feature_id: featureId },
            include: [{ model: PlanFeature, as: 'feature' }]
        });
    }

    async removeFeatureValue(
        planId: number,
        featureId: number,
        userId: string
    ): Promise<boolean> {
        const affectedCount = await this.planFeatureValueModel.destroy({
            where: { plan_id: planId, feature_id: featureId }
        });
        return affectedCount > 0;
    }
}
