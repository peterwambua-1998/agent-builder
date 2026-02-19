import {
    IsNotEmpty,
    IsNumber,
    IsString,
    IsOptional,
    IsBoolean,
    IsDateString,
    MaxLength
} from 'class-validator';

export class CreatePaymentMethodDto {
    @IsNotEmpty()
    @IsNumber()
    subscriber_id: number;

    @IsNotEmpty()
    @IsString()
    @MaxLength(50)
    provider: string;

    @IsNotEmpty()
    @IsString()
    @MaxLength(50)
    payment_type: string;

    @IsOptional()
    @IsBoolean()
    is_default?: boolean;

    @IsNotEmpty()
    details: object;

    @IsOptional()
    @IsBoolean()
    is_valid?: boolean;

    @IsOptional()
    @IsDateString()
    expires_at?: string;
}
