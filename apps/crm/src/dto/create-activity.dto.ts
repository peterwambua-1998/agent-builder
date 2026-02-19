import {
    IsString,
    IsOptional,
    IsEnum,
    IsUUID,
    IsDate,
    IsObject,
    IsBoolean
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ActivityType } from '../models/lead-activity.model';

export class CreateActivityDto {
    @ApiProperty({ enum: ActivityType })
    @IsEnum(ActivityType)
    type: ActivityType;

    @ApiProperty()
    @IsString()
    title: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    description?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsObject()
    metadata?: Record<string, any>;

    @ApiPropertyOptional()
    @IsOptional()
    @IsUUID()
    performedBy?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsDate()
    @Type(() => Date)
    activityDate?: Date;

    @ApiPropertyOptional()
    @IsOptional()
    @IsBoolean()
    isAutomated?: boolean;
}
