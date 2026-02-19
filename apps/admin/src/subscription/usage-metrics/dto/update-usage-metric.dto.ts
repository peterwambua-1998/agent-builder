import { PartialType } from '@nestjs/swagger';
import { CreateUsageMetricDto } from './create-usage-metric.dto';

export class UpdateUsageMetricDto extends PartialType(CreateUsageMetricDto) {}
