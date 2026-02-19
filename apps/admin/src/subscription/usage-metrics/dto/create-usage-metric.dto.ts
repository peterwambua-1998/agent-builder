import {
    IsNotEmpty,
    IsNumber,
    IsOptional,
    IsDateString,
    IsPositive
} from 'class-validator';

export class CreateUsageMetricDto {
    @IsNotEmpty()
    @IsNumber()
    subscriber_id: number;

    @IsNotEmpty()
    @IsDateString()
    date: string;

    @IsOptional()
    @IsNumber()
    @IsPositive()
    total_messages?: number;

    @IsOptional()
    @IsNumber()
    @IsPositive()
    total_sessions?: number;

    @IsOptional()
    @IsNumber()
    @IsPositive()
    total_tokens?: number;

    @IsOptional()
    @IsNumber()
    @IsPositive()
    total_functions_executed?: number;

    @IsOptional()
    @IsNumber()
    @IsPositive()
    total_images_generated?: number;

    @IsOptional()
    @IsNumber()
    @IsPositive()
    api_calls?: number;

    @IsOptional()
    @IsNumber()
    @IsPositive()
    estimated_cost?: number;
}
