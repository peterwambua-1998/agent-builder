import {
    IsOptional,
    IsEnum,
    IsDateString,
    IsUUID,
    IsNumber,
    Min
} from 'class-validator';
import { Type } from 'class-transformer';
import {
    FollowUpChannel,
    FollowUpPriority,
    FollowUpStatus
} from '../models/lead-follow-up.model';

export class FollowUpFiltersDto {
    @IsOptional()
    @IsUUID()
    leadId?: string;

    @IsOptional()
    @IsUUID()
    assignedTo?: string;

    @IsOptional()
    @IsEnum(FollowUpChannel)
    channel?: FollowUpChannel;

    @IsOptional()
    @IsEnum(FollowUpPriority)
    priority?: FollowUpPriority;

    @IsOptional()
    @IsEnum(FollowUpStatus)
    status?: FollowUpStatus;

    @IsOptional()
    @IsDateString()
    scheduledAfter?: string;

    @IsOptional()
    @IsDateString()
    scheduledBefore?: string;

    @IsOptional()
    @Type(() => Number)
    @IsNumber()
    @Min(1)
    page?: number = 1;

    @IsOptional()
    @Type(() => Number)
    @IsNumber()
    @Min(1)
    limit?: number = 10;

    @IsOptional()
    sortBy?: string = 'scheduledDate';

    @IsOptional()
    sortOrder?: 'ASC' | 'DESC' = 'ASC';
}
