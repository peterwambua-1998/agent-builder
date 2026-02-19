import {
    IsNotEmpty,
    IsNumber,
    IsOptional,
    IsString,
    IsBoolean,
    IsDateString,
    IsIn
} from 'class-validator';

export class CreateSubscriptionDto {
    @IsNotEmpty()
    @IsNumber()
    subscriber_id: number;

    @IsNotEmpty()
    @IsNumber()
    plan_id: number;

    @IsOptional()
    @IsString()
    @IsIn(['trial', 'active', 'past_due', 'canceled', 'expired'])
    status?: string;

    @IsOptional()
    @IsString()
    @IsIn(['monthly', 'annual'])
    billing_frequency?: string;

    @IsOptional()
    @IsDateString()
    start_date?: string;

    @IsOptional()
    @IsNumber()
    trial_days?: number;

    @IsOptional()
    @IsDateString()
    next_billing_date?: string;

    @IsOptional()
    @IsDateString()
    end_date?: string;

    @IsOptional()
    @IsBoolean()
    auto_renew?: boolean;

    @IsOptional()
    @IsNumber()
    payment_method_id?: number;
}
