import { Injectable } from '@nestjs/common';
import { SubscriberUsageMetric } from './models/subscriber-usage-metric.model';
import { Subscriber } from '../subscribers/models/subscriber.model';
import type { CreateUsageMetricDto } from './dto/create-usage-metric.dto';
import type { UpdateUsageMetricDto } from './dto/update-usage-metric.dto';
import { Op } from 'sequelize';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class UsageMetricsService {
    constructor(
        @InjectModel(SubscriberUsageMetric)
        private readonly usageMetricModel: typeof SubscriberUsageMetric
    ) {}
    async create(
        createUsageMetricDto: CreateUsageMetricDto,
        userId: string
    ): Promise<SubscriberUsageMetric> {
        return this.usageMetricModel.create({
            ...createUsageMetricDto,
            created_by_user_id: userId
        } as any);
    }

    async findBySubscriber(
        subscriberId: number,
        startDate?: Date,
        endDate?: Date,
        userId?: string
    ): Promise<SubscriberUsageMetric[]> {
        const whereClause: any = { subscriber_id: subscriberId };
        if (startDate && endDate) {
            whereClause.date = {
                [Op.between]: [startDate, endDate]
            };
        } else if (startDate) {
            whereClause.date = {
                [Op.gte]: startDate
            };
        } else if (endDate) {
            whereClause.date = {
                [Op.lte]: endDate
            };
        }
        // if (userId) {
        //   whereClause.created_by_user_id = userId;
        // }
        return this.usageMetricModel.findAll({
            where: whereClause,
            include: [{ model: Subscriber, as: 'subscriber' }],
            order: [['date', 'DESC']]
        });
    }

    async findByDate(
        subscriberId: number,
        date: Date,
        userId?: string
    ): Promise<SubscriberUsageMetric | null> {
        const whereClause: any = {
            subscriber_id: subscriberId,
            date
        };
        // if (userId) {
        //   whereClause.created_by_user_id = userId;
        // }
        return this.usageMetricModel.findOne({
            where: whereClause,
            include: [{ model: Subscriber, as: 'subscriber' }]
        });
    }

    async findCurrentMonth(
        subscriberId: number,
        userId?: string
    ): Promise<SubscriberUsageMetric[]> {
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        return this.findBySubscriber(
            subscriberId,
            startOfMonth,
            endOfMonth,
            userId
        );
    }

    async findCurrentWeek(
        subscriberId: number,
        userId?: string
    ): Promise<SubscriberUsageMetric[]> {
        const now = new Date();
        const startOfWeek = new Date(now.setDate(now.getDate() - now.getDay()));
        const endOfWeek = new Date(
            now.setDate(now.getDate() - now.getDay() + 6)
        );
        return this.findBySubscriber(
            subscriberId,
            startOfWeek,
            endOfWeek,
            userId
        );
    }

    async getMonthlyTotals(
        subscriberId: number,
        year: number,
        month: number,
        userId?: string
    ): Promise<any> {
        const startDate = new Date(year, month - 1, 1);
        const endDate = new Date(year, month, 0);
        const metrics = await this.findBySubscriber(
            subscriberId,
            startDate,
            endDate,
            userId
        );
        return metrics.reduce(
            (totals, metric) => ({
                total_messages: totals.total_messages + metric.total_messages,
                total_sessions: totals.total_sessions + metric.total_sessions,
                total_tokens: totals.total_tokens + metric.total_tokens,
                total_functions_executed:
                    totals.total_functions_executed +
                    metric.total_functions_executed,
                total_images_generated:
                    totals.total_images_generated +
                    metric.total_images_generated,
                api_calls: totals.api_calls + metric.api_calls,
                estimated_cost:
                    totals.estimated_cost + Number(metric.estimated_cost || 0)
            }),
            {
                total_messages: 0,
                total_sessions: 0,
                total_tokens: 0,
                total_functions_executed: 0,
                total_images_generated: 0,
                api_calls: 0,
                estimated_cost: 0
            }
        );
    }

    async update(
        subscriberId: number,
        date: Date,
        updateUsageMetricDto: UpdateUsageMetricDto,
        userId: string
    ): Promise<SubscriberUsageMetric | null> {
        const [affectedCount] = await this.usageMetricModel.update(
            updateUsageMetricDto,
            {
                where: { subscriber_id: subscriberId, date }
            }
        );
        if (affectedCount === 0) {
            return null;
        }
        return this.findByDate(subscriberId, date, userId);
    }

    async upsert(
        subscriberId: number,
        date: Date,
        usageData: Partial<CreateUsageMetricDto>,
        userId: string
    ): Promise<SubscriberUsageMetric> {
        const [metric, created] = await this.usageMetricModel.findOrCreate({
            where: { subscriber_id: subscriberId, date },
            defaults: {
                subscriber_id: subscriberId,
                date,
                ...usageData,
                created_by_user_id: userId // Add userId to defaults for new records
            }
        });
        if (!created) {
            // Update existing record by adding to current values
            await metric.update({
                total_messages:
                    metric.total_messages + (usageData.total_messages || 0),
                total_sessions:
                    metric.total_sessions + (usageData.total_sessions || 0),
                total_tokens:
                    metric.total_tokens + (usageData.total_tokens || 0),
                total_functions_executed:
                    metric.total_functions_executed +
                    (usageData.total_functions_executed || 0),
                total_images_generated:
                    metric.total_images_generated +
                    (usageData.total_images_generated || 0),
                api_calls: metric.api_calls + (usageData.api_calls || 0),
                estimated_cost:
                    Number(metric.estimated_cost || 0) +
                    Number(usageData.estimated_cost || 0),
                updated_by_user_id: userId // Add userId for updates
            });
        }
        return metric;
    }

    async remove(
        subscriberId: number,
        date: Date,
        userId: string
    ): Promise<boolean> {
        const affectedCount = await this.usageMetricModel.destroy({
            where: { subscriber_id: subscriberId, date }
        });
        return affectedCount > 0;
    }

    async findOne(
        id: number,
        userId?: string
    ): Promise<SubscriberUsageMetric | null> {
        const whereClause: any = { id };
        // if (userId) {
        //   whereClause.created_by_user_id = userId;
        // }
        return this.usageMetricModel.findByPk(id, {
            include: [{ model: Subscriber, as: 'subscriber' }]
        });
    }
}
