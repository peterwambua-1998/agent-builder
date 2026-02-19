import {
    IsString,
    IsNotEmpty,
    IsOptional,
    IsArray,
    IsInt,
    Min,
    Matches,
    ArrayNotEmpty,
    IsIn,
    IsBoolean,
    ValidateNested,
    IsUUID
} from 'class-validator';
import { Expose, Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { UUID } from 'sequelize';

const DAYS_OF_WEEK = [
    'Sunday',
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday'
];

class BreakDto {
    @ApiProperty({ description: 'Break ID', required: false })
    @IsOptional()
    @IsString()
    id?: string;

    @ApiProperty({ description: 'Break name', example: 'Lunch Break' })
    @IsString()
    @IsNotEmpty()
    name: string;

    @ApiProperty({ description: 'Break start time', example: '12:00' })
    @IsString()
    @Matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    startTime: string;

    @ApiProperty({ description: 'Break end time', example: '13:00' })
    @IsString()
    @Matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    endTime: string;
}

class NotificationsDto {
    @ApiProperty({ description: 'Notify agents when assigned', default: true })
    @IsBoolean()
    notifyAgentsOnAssignment: boolean;

    @ApiProperty({ description: 'Send reminders before shift', default: false })
    @IsBoolean()
    sendReminders: boolean;
}

class CoverRequestsDto {
    @ApiProperty({ description: 'Allow cover requests', default: true })
    @IsBoolean()
    allowCoverRequests: boolean;

    @ApiProperty({ description: 'Auto-approve cover requests', default: false })
    @IsBoolean()
    autoApproveCoverRequests: boolean;
}

class AdvancedSettingsDto {
    @ApiProperty({
        description: 'Recurrence pattern',
        enum: ['weekly', 'once'],
        default: 'weekly'
    })
    @IsIn(['weekly', 'once'])
    recurrence: 'weekly' | 'once';

    @ApiProperty({ description: 'Overlap in minutes', default: 15 })
    @IsInt()
    @Min(0)
    overlapMinutes: number;

    @ApiProperty({ description: 'Notification settings' })
    @ValidateNested()
    @Type(() => NotificationsDto)
    notifications: NotificationsDto;

    @ApiProperty({ description: 'Cover request settings' })
    @ValidateNested()
    @Type(() => CoverRequestsDto)
    coverRequests: CoverRequestsDto;
}

export class CreateShiftDto {
    @Expose()
    @ApiProperty({
        description: 'ID of the project',
        example: 'c7d1d435-1e38-4aa2-8313-d54f6e9f4eb4'
    })
    @IsUUID()
    projectId: string;

    @Expose()
    @ApiProperty({
        description: 'ID of the user creating the shift',
        example: 'f9c6211a-bc2a-44c1-8cf9-23e4f2d5c5e2'
    })
    @IsUUID()
    userId: string;

    @Expose()
    @ApiProperty({ description: 'Shift name', example: 'Morning Support' })
    @IsString()
    @IsNotEmpty()
    name: string;

    @Expose()
    @ApiProperty({ description: 'Shift description', required: false })
    @IsString()
    @IsOptional()
    description?: string;

    @Expose()
    @ApiProperty({ description: 'Shift color class', example: 'bg-green-100' })
    @IsString()
    @IsNotEmpty()
    color: string;

    @Expose()
    @ApiProperty({ description: 'Shift start time', example: '09:00' })
    @IsString()
    @IsNotEmpty()
    @Matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, {
        message: 'Invalid start time format'
    })
    startTime: string;

    @Expose()
    @ApiProperty({ description: 'Shift end time', example: '17:00' })
    @IsString()
    @IsNotEmpty()
    @Matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, {
        message: 'Invalid end time format'
    })
    endTime: string;

    @Expose()
    @ApiProperty({
        description: 'Days of the week',
        example: ['Monday', 'Tuesday']
    })
    @IsArray()
    @ArrayNotEmpty()
    @IsString({ each: true })
    @IsIn(DAYS_OF_WEEK, { each: true })
    days: string[];

    @Expose()
    @ApiProperty({ description: 'Required number of agents', example: 2 })
    @IsInt()
    @Min(1)
    agentCount: number;

    @ApiProperty({
        description: 'Breaks during the shift',
        type: [BreakDto],
        required: false
    })
    @IsOptional()
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => BreakDto)
    breaks?: BreakDto[];

    @ApiProperty({
        description:
            'Skill IDs required for this shift (from skill management service)',
        required: false
    })
    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    skillIds?: string[];

    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    focusArea?: string[];

    @ApiProperty({
        description: 'Agent IDs to assign to this shift',
        required: false
    })
    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    agentIds?: string[];

    @ApiProperty({
        description: 'Validate shift times against business hours',
        default: true,
        required: false
    })
    @IsOptional()
    @IsBoolean()
    validateBusinessHours?: boolean;

    @ApiProperty({
        description: 'Advanced settings for the shift',
        required: false
    })
    @IsOptional()
    @ValidateNested()
    @Type(() => AdvancedSettingsDto)
    advancedSettings?: AdvancedSettingsDto;
}
