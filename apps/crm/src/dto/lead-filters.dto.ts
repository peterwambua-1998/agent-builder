import {
    IsOptional,
    IsEnum,
    IsUUID,
    IsNumber,
    IsDate,
    IsArray,
    IsString,
    Min,
    Max
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { LeadSource, LeadStatus, LeadPriority } from '../models/lead.model';

export class LeadFiltersDto {
    @ApiPropertyOptional()
    @IsOptional()
    @IsEnum(LeadStatus)
    status?: LeadStatus;

    @ApiPropertyOptional()
    @IsOptional()
    @IsEnum(LeadSource)
    source?: LeadSource;

    @ApiPropertyOptional()
    @IsOptional()
    @IsEnum(LeadPriority)
    priority?: LeadPriority;

    @ApiPropertyOptional()
    @IsOptional()
    @IsUUID()
    assignedTo?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsUUID()
    projectId?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsNumber()
    @Min(0)
    @Max(100)
    minScore?: number;

    @ApiPropertyOptional()
    @IsOptional()
    @IsNumber()
    @Min(0)
    @Max(100)
    maxScore?: number;

    @ApiPropertyOptional()
    @IsOptional()
    @IsDate()
    @Type(() => Date)
    createdAfter?: Date;

    @ApiPropertyOptional()
    @IsOptional()
    @IsDate()
    @Type(() => Date)
    createdBefore?: Date;

    @ApiPropertyOptional()
    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    tags?: string[];

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    search?: string;

    @ApiPropertyOptional()
    @IsNumber()
    @Type(() => Number)
    page: number;

    @ApiPropertyOptional()
    @IsNumber()
    @Type(() => Number)
    limit: number;

    @ApiPropertyOptional()
    @IsString()
    sortBy: string = 'createdAt';

    @ApiPropertyOptional()
    @IsEnum(['ASC', 'DESC'])
    sortOrder: 'ASC' | 'DESC' = 'DESC';
}
