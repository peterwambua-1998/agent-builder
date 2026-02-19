import { Controller } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';
import { PlanFeaturesService } from './plan-features.service';
import type { CreatePlanFeatureDto } from './dto/create-plan-feature.dto';
import type { UpdatePlanFeatureDto } from './dto/update-plan-feature.dto';
import type { CreatePlanFeatureValueDto } from './dto/create-plan-feature-value.dto';
import { ResponseUtil } from '../common/utils/response.util';

@Controller()
export class PlanFeaturesController {
    constructor(private readonly planFeaturesService: PlanFeaturesService) {}

    // Plan Features
    @MessagePattern('subscription.features.create')
    async createFeature(data: {
        createFeatureDto: CreatePlanFeatureDto;
        authorization?: string;
        userId: string;
    }) {
        try {
            const result = await this.planFeaturesService.createFeature(
                data.createFeatureDto,
                data.userId
            );
            return ResponseUtil.success(
                result,
                'Plan feature created successfully',
                201
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to create plan feature',
                error.message,
                400
            );
        }
    }

    @MessagePattern('subscription.features.findAll')
    async findAllFeatures(data: { authorization?: string; userId?: string }) {
        try {
            const result = await this.planFeaturesService.findAllFeatures(
                data.userId
            );
            return ResponseUtil.success(
                result,
                'Plan features retrieved successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to retrieve plan features',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.features.findOne')
    async findOneFeature(data: {
        id: number;
        authorization?: string;
        userId?: string;
    }) {
        try {
            const result = await this.planFeaturesService.findOneFeature(
                data.id,
                data.userId
            );
            if (!result) {
                return ResponseUtil.error('Plan feature not found', null, 404);
            }
            return ResponseUtil.success(
                result,
                'Plan feature retrieved successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to retrieve plan feature',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.features.update')
    async updateFeature(data: {
        id: number;
        updateFeatureDto: UpdatePlanFeatureDto;
        authorization?: string;
        userId: string;
    }) {
        try {
            const result = await this.planFeaturesService.updateFeature(
                data.id,
                data.updateFeatureDto,
                data.userId
            );
            if (!result) {
                return ResponseUtil.error('Plan feature not found', null, 404);
            }
            return ResponseUtil.success(
                result,
                'Plan feature updated successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to update plan feature',
                error.message,
                400
            );
        }
    }

    // Plan Feature Values
    @MessagePattern('subscription.feature-values.create')
    async createFeatureValue(data: {
        createFeatureValueDto: CreatePlanFeatureValueDto;
        authorization?: string;
        userId: string;
    }) {
        try {
            const result = await this.planFeaturesService.createFeatureValue(
                data.createFeatureValueDto,
                data.userId
            );
            return ResponseUtil.success(
                result,
                'Plan feature value created successfully',
                201
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to create plan feature value',
                error.message,
                400
            );
        }
    }

    @MessagePattern('subscription.feature-values.findByPlan')
    async findFeatureValuesByPlan(data: {
        planId: number;
        authorization?: string;
        userId?: string;
    }) {
        try {
            const result =
                await this.planFeaturesService.findFeatureValuesByPlan(
                    data.planId,
                    data.userId
                );
            return ResponseUtil.success(
                result,
                'Plan feature values retrieved successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to retrieve plan feature values',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.feature-values.update')
    async updateFeatureValue(data: {
        planId: number;
        featureId: number;
        updateData: Partial<CreatePlanFeatureValueDto>;
        authorization?: string;
        userId: string;
    }) {
        try {
            const result = await this.planFeaturesService.updateFeatureValue(
                data.planId,
                data.featureId,
                data.updateData,
                data.userId
            );
            if (!result) {
                return ResponseUtil.error(
                    'Plan feature value not found',
                    null,
                    404
                );
            }
            return ResponseUtil.success(
                result,
                'Plan feature value updated successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to update plan feature value',
                error.message,
                400
            );
        }
    }

    @MessagePattern('subscription.feature-values.remove')
    async removeFeatureValue(data: {
        planId: number;
        featureId: number;
        authorization?: string;
        userId: string;
    }) {
        try {
            const result = await this.planFeaturesService.removeFeatureValue(
                data.planId,
                data.featureId,
                data.userId
            );
            if (!result) {
                return ResponseUtil.error(
                    'Plan feature value not found',
                    null,
                    404
                );
            }
            return ResponseUtil.success(
                null,
                'Plan feature value removed successfully',
                204
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to remove plan feature value',
                error.message,
                500
            );
        }
    }
}
