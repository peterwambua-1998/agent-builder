import { ApiProperty } from '@nestjs/swagger';
import {
    IsString,
    IsNotEmpty,
    IsOptional,
    IsIn,
    ValidateNested,
    IsBoolean
} from 'class-validator';
import { Type } from 'class-transformer';

class BusinessDayHoursDto {
    @ApiProperty({ description: 'Start time', example: '08:00' })
    @IsString()
    @IsNotEmpty()
    start: string;

    @ApiProperty({ description: 'End time', example: '17:00' })
    @IsString()
    @IsNotEmpty()
    end: string;

    @ApiProperty({ description: 'Whether the day is enabled', example: true })
    @IsBoolean()
    enabled: boolean;
}

class BusinessDaysHoursDto {
    @ApiProperty({ description: 'Monday hours', type: BusinessDayHoursDto })
    @ValidateNested()
    @Type(() => BusinessDayHoursDto)
    Monday: BusinessDayHoursDto;

    @ApiProperty({ description: 'Tuesday hours', type: BusinessDayHoursDto })
    @ValidateNested()
    @Type(() => BusinessDayHoursDto)
    Tuesday: BusinessDayHoursDto;

    @ApiProperty({ description: 'Wednesday hours', type: BusinessDayHoursDto })
    @ValidateNested()
    @Type(() => BusinessDayHoursDto)
    Wednesday: BusinessDayHoursDto;

    @ApiProperty({ description: 'Thursday hours', type: BusinessDayHoursDto })
    @ValidateNested()
    @Type(() => BusinessDayHoursDto)
    Thursday: BusinessDayHoursDto;

    @ApiProperty({ description: 'Friday hours', type: BusinessDayHoursDto })
    @ValidateNested()
    @Type(() => BusinessDayHoursDto)
    Friday: BusinessDayHoursDto;

    @ApiProperty({ description: 'Saturday hours', type: BusinessDayHoursDto })
    @ValidateNested()
    @Type(() => BusinessDayHoursDto)
    Saturday: BusinessDayHoursDto;

    @ApiProperty({ description: 'Sunday hours', type: BusinessDayHoursDto })
    @ValidateNested()
    @Type(() => BusinessDayHoursDto)
    Sunday: BusinessDayHoursDto;
}

export class CreateProjectSettingDto {
    @ApiProperty({
        description: 'Project ID',
        example: '123e4567-e89b-12d3-a456-426614174000',
        required: true
    })
    @IsString()
    @IsNotEmpty()
    projectId: string;

    @ApiProperty({
        description: 'Project name',
        example: 'My Project',
        required: false
    })
    @IsString()
    @IsOptional()
    projectName?: string;

    @ApiProperty({
        description: 'Default language',
        example: 'English',
        required: false
    })
    @IsString()
    @IsOptional()
    defaultLanguage?: string;

    @IsString()
    @IsOptional()
    currency?: string;

    @ApiProperty({
        description: 'Time zone',
        example: '(UTC+03:00) Nairobi',
        required: false
    })
    @IsString()
    @IsOptional()
    timeZone?: string;

    @ApiProperty({
        description: 'Ticket number format',
        example: 'TIC2025-00{id}',
        required: false
    })
    @IsString()
    @IsOptional()
    ticketNumberFormat?: string;

    @ApiProperty({
        description: 'Employee ID format',
        example: 'EMP-{year}-{id}',
        required: false
    })
    @IsString()
    @IsOptional()
    employeeIdFormat?: string;

    @ApiProperty({
        description: 'First day of week',
        enum: [
            'Monday',
            'Tuesday',
            'Wednesday',
            'Thursday',
            'Friday',
            'Saturday',
            'Sunday'
        ],
        example: 'Monday',
        required: false
    })
    @IsOptional()
    @IsIn([
        'Monday',
        'Tuesday',
        'Wednesday',
        'Thursday',
        'Friday',
        'Saturday',
        'Sunday'
    ])
    firstDayOfWeek?:
        | 'Monday'
        | 'Tuesday'
        | 'Wednesday'
        | 'Thursday'
        | 'Friday'
        | 'Saturday'
        | 'Sunday';

    @ApiProperty({
        description: 'Business days and hours',
        type: BusinessDaysHoursDto,
        required: false
    })
    @IsOptional()
    @ValidateNested()
    @Type(() => BusinessDaysHoursDto)
    businessDaysHours?: BusinessDaysHoursDto;

    @ApiProperty({
        description: 'Whether settings are active',
        example: true,
        required: false
    })
    @IsOptional()
    @IsBoolean()
    isActive?: boolean;
}
