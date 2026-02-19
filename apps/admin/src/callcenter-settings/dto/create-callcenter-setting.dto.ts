import { Type } from 'class-transformer';
import {
    IsArray,
    IsBoolean,
    IsInt,
    IsOptional,
    IsString,
    Matches,
    Min,
    ValidateNested,
    MaxLength
} from 'class-validator';

// Define BusinessHour and CallCenterStats as classes directly within this DTO file.
// These will now serve as the canonical types for these nested objects within the backend.
export class BusinessHour {
    @IsString()
    dayOfWeek: string;

    @IsBoolean()
    isOpen: boolean;

    @IsOptional()
    @IsString()
    @Matches(/^([01]\d|2[0-3]):([0-5]\d)$/, {
        message: 'startTime must be in HH:MM format'
    })
    startTime: string | null;

    @IsOptional()
    @IsString()
    @Matches(/^([01]\d|2[0-3]):([0-5]\d)$/, {
        message: 'endTime must be in HH:MM format'
    })
    endTime: string | null;

    @IsBoolean()
    partialClosure: boolean;

    @IsOptional()
    @IsString()
    @Matches(/^([01]\d|2[0-3]):([0-5]\d)$/, {
        message: 'closureStart must be in HH:MM format'
    })
    closureStart: string | null;

    @IsOptional()
    @IsString()
    @Matches(/^([01]\d|2[0-3]):([0-5]\d)$/, {
        message: 'closureEnd must be in HH:MM format'
    })
    closureEnd: string | null;
}

export class CallCenterStats {
    @IsInt()
    @Min(0)
    active_agents: number;

    @IsInt()
    @Min(0)
    total_agents: number;

    @IsInt()
    @Min(0)
    current_queue: number;

    @IsInt()
    @Min(0)
    avg_wait_time: number;

    @IsInt()
    @Min(0)
    avg_handling_time: number;
}

export class CreateCallCenterSettingDto {
    @IsInt()
    @Min(0)
    maxWaitTime: number;

    @IsOptional()
    @IsBoolean()
    use24HourFormat?: boolean;

    @IsString()
    @MaxLength(500)
    welcomeMessage: string;

    @IsString()
    @MaxLength(500)
    outOfOfficeMessage: string;

    @IsString()
    @MaxLength(500)
    notOpenYetMessage: string;

    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => BusinessHour) // Use the locally defined BusinessHour class
    businessHours: BusinessHour[];

    @ValidateNested()
    @Type(() => CallCenterStats) // Use the locally defined CallCenterStats class
    stats: CallCenterStats;
}