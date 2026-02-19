import {
    IsNotEmpty,
    IsNumber,
    IsOptional,
    IsString,
    IsEmail,
    IsIn
} from 'class-validator';

export class CreateBillingDto {
    @IsNotEmpty()
    @IsNumber()
    subscriber_id: number;

    @IsOptional()
    billing_address?: object;

    @IsOptional()
    @IsString()
    vat_number?: string;

    @IsOptional()
    @IsEmail()
    billing_email?: string;

    @IsOptional()
    payment_method_details?: object;

    @IsOptional()
    @IsString()
    @IsIn(['monthly', 'annual'])
    billing_frequency?: string;

    @IsOptional()
    next_billing_date?: Date;
}
