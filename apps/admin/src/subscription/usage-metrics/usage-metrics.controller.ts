import { Controller } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';
import { UsageMetricsService } from './usage-metrics.service';
import type { CreateUsageMetricDto } from './dto/create-usage-metric.dto';
import type { UpdateUsageMetricDto } from './dto/update-usage-metric.dto';
import { ResponseUtil } from '../common/utils/response.util';

@Controller()
export class UsageMetricsController {
    constructor(private readonly usageMetricsService: UsageMetricsService) {}

    @MessagePattern('subscription.usage-metrics.create')
    async create(data: {
        createUsageMetricDto: CreateUsageMetricDto;
        authorization?: string;
        userId: string;
    }) {
        try {
            const result = await this.usageMetricsService.create(
                data.createUsageMetricDto,
                data.userId
            );
            return ResponseUtil.success(
                result,
                'Usage metric created successfully',
                201
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to create usage metric',
                error.message,
                400
            );
        }
    }

    @MessagePattern('subscription.usage-metrics.findBySubscriber')
    async findBySubscriber(data: {
        subscriberId: number;
        startDate?: string;
        endDate?: string;
        authorization?: string;
        userId?: string;
    }) {
        try {
            const startDate = data.startDate
                ? new Date(data.startDate)
                : undefined;
            const endDate = data.endDate ? new Date(data.endDate) : undefined;
            const result = await this.usageMetricsService.findBySubscriber(
                data.subscriberId,
                startDate,
                endDate,
                data.userId
            );
            return ResponseUtil.success(
                result,
                'Usage metrics retrieved successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to retrieve usage metrics',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.usage-metrics.findByDate')
    async findByDate(data: {
        subscriberId: number;
        date: string;
        authorization?: string;
        userId?: string;
    }) {
        try {
            const date = new Date(data.date);
            const result = await this.usageMetricsService.findByDate(
                data.subscriberId,
                date,
                data.userId
            );
            if (!result) {
                return ResponseUtil.error('Usage metric not found', null, 404);
            }
            return ResponseUtil.success(
                result,
                'Usage metric retrieved successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to retrieve usage metric',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.usage-metrics.findCurrentMonth')
    async findCurrentMonth(data: {
        subscriberId: number;
        authorization?: string;
        userId?: string;
    }) {
        try {
            const result = await this.usageMetricsService.findCurrentMonth(
                data.subscriberId,
                data.userId
            );
            return ResponseUtil.success(
                result,
                'Current month usage metrics retrieved successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to retrieve current month usage metrics',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.usage-metrics.findCurrentWeek')
    async findCurrentWeek(data: {
        subscriberId: number;
        authorization?: string;
        userId?: string;
    }) {
        try {
            const result = await this.usageMetricsService.findCurrentWeek(
                data.subscriberId,
                data.userId
            );
            return ResponseUtil.success(
                result,
                'Current week usage metrics retrieved successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to retrieve current week usage metrics',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.usage-metrics.getMonthlyTotals')
    async getMonthlyTotals(data: {
        subscriberId: number;
        year: number;
        month: number;
        authorization?: string;
        userId?: string;
    }) {
        try {
            const result = await this.usageMetricsService.getMonthlyTotals(
                data.subscriberId,
                data.year,
                data.month,
                data.userId
            );
            return ResponseUtil.success(
                result,
                'Monthly usage totals retrieved successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to retrieve monthly usage totals',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.usage-metrics.findOne')
    async findOne(data: {
        id: number;
        authorization?: string;
        userId?: string;
    }) {
        try {
            const result = await this.usageMetricsService.findOne(
                data.id,
                data.userId
            );
            if (!result) {
                return ResponseUtil.error('Usage metric not found', null, 404);
            }
            return ResponseUtil.success(
                result,
                'Usage metric retrieved successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to retrieve usage metric',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.usage-metrics.update')
    async update(data: {
        subscriberId: number;
        date: string;
        updateUsageMetricDto: UpdateUsageMetricDto;
        authorization?: string;
        userId: string;
    }) {
        try {
            const date = new Date(data.date);
            const result = await this.usageMetricsService.update(
                data.subscriberId,
                date,
                data.updateUsageMetricDto,
                data.userId
            );
            if (!result) {
                return ResponseUtil.error('Usage metric not found', null, 404);
            }
            return ResponseUtil.success(
                result,
                'Usage metric updated successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to update usage metric',
                error.message,
                400
            );
        }
    }

    @MessagePattern('subscription.usage-metrics.upsert')
    async upsert(data: {
        subscriberId: number;
        date: string;
        usageData: Partial<CreateUsageMetricDto>;
        authorization?: string;
        userId: string;
    }) {
        try {
            const date = new Date(data.date);
            const result = await this.usageMetricsService.upsert(
                data.subscriberId,
                date,
                data.usageData,
                data.userId
            );
            return ResponseUtil.success(
                result,
                'Usage metric saved successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to save usage metric',
                error.message,
                400
            );
        }
    }

    @MessagePattern('subscription.usage-metrics.remove')
    async remove(data: {
        subscriberId: number;
        date: string;
        authorization?: string;
        userId: string;
    }) {
        try {
            const date = new Date(data.date);
            const result = await this.usageMetricsService.remove(
                data.subscriberId,
                date,
                data.userId
            );
            if (!result) {
                return ResponseUtil.error('Usage metric not found', null, 404);
            }
            return ResponseUtil.success(
                null,
                'Usage metric deleted successfully',
                204
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to delete usage metric',
                error.message,
                500
            );
        }
    }
}
