import {
    IsNotEmpty,
    IsNumber,
    IsString,
    IsOptional,
    IsDateString,
    IsPositive,
    MaxLength
} from 'class-validator';

export class CreatePaymentTransactionDto {
    @IsNotEmpty()
    @IsNumber()
    subscriber_id: number;

    @IsOptional()
    @IsNumber()
    invoice_id?: number;

    @IsOptional()
    @IsNumber()
    payment_method_id?: number;

    @IsNotEmpty()
    @IsNumber()
    @IsPositive()
    amount: number;

    @IsOptional()
    @IsString()
    @MaxLength(3)
    currency?: string;

    @IsNotEmpty()
    @IsString()
    @MaxLength(50)
    status: string;

    @IsOptional()
    @IsString()
    @MaxLength(255)
    provider_transaction_id?: string;

    @IsOptional()
    @IsDateString()
    transaction_date?: string;

    @IsOptional()
    provider_response?: object;

    @IsOptional()
    @IsString()
    notes?: string;
}
