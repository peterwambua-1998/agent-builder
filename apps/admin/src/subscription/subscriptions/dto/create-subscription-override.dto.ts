import {
    IsNotEmpty,
    IsNumber,
    IsOptional,
    IsString,
    IsBoolean,
    IsDateString,
    MaxLength
} from 'class-validator';

export class CreateSubscriptionOverrideDto {
    @IsNotEmpty()
    @IsNumber()
    subscription_id: number;

    @IsNotEmpty()
    @IsNumber()
    feature_id: number;

    @IsOptional()
    @IsNumber()
    numeric_value?: number;

    @IsOptional()
    @IsBoolean()
    boolean_value?: boolean;

    @IsOptional()
    @IsString()
    text_value?: string;

    @IsOptional()
    @IsString()
    override_reason?: string;

    @IsOptional()
    @IsDateString()
    valid_until?: string;

    @IsOptional()
    @IsString()
    @MaxLength(100)
    created_by?: string;
}
