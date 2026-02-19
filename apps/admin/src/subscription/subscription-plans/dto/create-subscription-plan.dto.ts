import {
    IsNotEmpty,
    IsString,
    IsOptional,
    IsBoolean,
    IsNumber,
    IsPositive,
    MaxLength
} from 'class-validator';

export class CreateSubscriptionPlanDto {
    @IsNotEmpty()
    @IsString()
    @MaxLength(100)
    name: string;

    @IsOptional()
    @IsString()
    description?: string;

    @IsOptional()
    @IsBoolean()
    is_active?: boolean;

    @IsNotEmpty()
    @IsNumber()
    @IsPositive()
    price_monthly: number;

    @IsNotEmpty()
    @IsNumber()
    @IsPositive()
    price_annual: number;

    @IsOptional()
    @IsNumber()
    @IsPositive()
    trial_days?: number;

    userId?: string;
}
