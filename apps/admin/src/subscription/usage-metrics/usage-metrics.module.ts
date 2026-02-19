import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { UsageMetricsService } from './usage-metrics.service';
import { UsageMetricsController } from './usage-metrics.controller';
import { SubscriberUsageMetric } from './models/subscriber-usage-metric.model';

@Module({
    imports: [SequelizeModule.forFeature([SubscriberUsageMetric])],
    controllers: [UsageMetricsController],
    providers: [UsageMetricsService],
    exports: [UsageMetricsService]
})
export class UsageMetricsModule {}
