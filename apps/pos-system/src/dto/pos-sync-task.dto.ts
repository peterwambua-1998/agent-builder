import {
    IsString,
    IsOptional,
    IsNumber,
    IsUUID,
    IsNotEmpty,
    MaxLength,
    IsIn,
    IsObject,
    IsDateString
} from 'class-validator';

export class CreatePosSyncTaskDto {
    @IsUUID()
    @IsNotEmpty()
    subscriber_pos_config_id: string;

    @IsString()
    @IsNotEmpty()
    @MaxLength(50)
    task_type: string;

    @IsString()
    @IsOptional()
    @IsIn(['Pending', 'Processing', 'Completed', 'Failed', 'Cancelled'])
    status?: string;

    @IsObject()
    @IsOptional()
    parameters?: any;

    @IsDateString()
    @IsOptional()
    scheduled_at?: string;
}

export class UpdatePosSyncTaskDto {
    @IsString()
    @IsOptional()
    @IsIn(['Pending', 'Processing', 'Completed', 'Failed', 'Cancelled'])
    status?: string;

    @IsObject()
    @IsOptional()
    parameters?: any;

    @IsObject()
    @IsOptional()
    result_summary?: any;

    @IsNumber()
    @IsOptional()
    items_processed?: number;

    @IsNumber()
    @IsOptional()
    items_succeeded?: number;

    @IsNumber()
    @IsOptional()
    items_failed?: number;

    @IsString()
    @IsOptional()
    error_details?: string;

    @IsDateString()
    @IsOptional()
    scheduled_at?: string;

    @IsDateString()
    @IsOptional()
    started_at?: string;

    @IsDateString()
    @IsOptional()
    completed_at?: string;
}
