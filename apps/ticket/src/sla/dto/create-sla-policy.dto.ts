import {
    IsString,
    IsNumber,
    IsBoolean,
    IsOptional,
    IsObject,
    IsArray,
    Min
} from 'class-validator';

export class CreateSLAPolicyDto {
    @IsString()
    name: string;

    @IsString()
    @IsOptional()
    description?: string;

    @IsObject()
    @IsOptional()
    conditions?: {
        category?: string[];
        priority?: string[];
        status?: string[];
    };

    @IsNumber()
    @Min(1)
    firstResponseMinutes: number;

    @IsNumber()
    @Min(1)
    resolutionMinutes: number;

    @IsNumber()
    @Min(1)
    @IsOptional()
    escalationThresholdMinutes?: number;

    @IsObject()
    @IsOptional()
    businessHours?: {
        enabled: boolean;
        startTime: string;
        endTime: string;
        timezone: string;
    };

    @IsBoolean()
    @IsOptional()
    excludeWeekends?: boolean;

    @IsBoolean()
    @IsOptional()
    excludeHolidays?: boolean;

    @IsNumber()
    @IsOptional()
    priority?: number;
}

export class UpdateSLAPolicyDto {
    @IsString()
    @IsOptional()
    name?: string;

    @IsString()
    @IsOptional()
    description?: string;

    @IsObject()
    @IsOptional()
    conditions?: {
        category?: string[];
        priority?: string[];
        status?: string[];
    };

    @IsNumber()
    @Min(1)
    @IsOptional()
    firstResponseMinutes?: number;

    @IsNumber()
    @Min(1)
    @IsOptional()
    resolutionMinutes?: number;

    @IsNumber()
    @Min(1)
    @IsOptional()
    escalationThresholdMinutes?: number;

    @IsObject()
    @IsOptional()
    businessHours?: {
        enabled: boolean;
        startTime: string;
        endTime: string;
        timezone: string;
    };

    @IsBoolean()
    @IsOptional()
    excludeWeekends?: boolean;

    @IsBoolean()
    @IsOptional()
    excludeHolidays?: boolean;

    @IsBoolean()
    @IsOptional()
    isActive?: boolean;

    @IsNumber()
    @IsOptional()
    priority?: number;
}
