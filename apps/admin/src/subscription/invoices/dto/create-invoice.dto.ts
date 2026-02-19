import {
    IsNotEmpty,
    IsNumber,
    IsString,
    IsOptional,
    IsDateString,
    IsIn,
    IsPositive
} from 'class-validator';

export class CreateInvoiceDto {
    @IsNotEmpty()
    @IsNumber()
    subscription_id: number;

    @IsNotEmpty()
    @IsNumber()
    @IsPositive()
    amount: number;

    @IsOptional()
    @IsNumber()
    @IsPositive()
    tax_amount?: number;

    @IsNotEmpty()
    @IsNumber()
    @IsPositive()
    total_amount: number;

    @IsOptional()
    @IsString()
    currency?: string;

    @IsOptional()
    @IsString()
    @IsIn(['draft', 'sent', 'paid', 'overdue', 'void'])
    status?: string;

    @IsNotEmpty()
    @IsDateString()
    issue_date: string;

    @IsNotEmpty()
    @IsDateString()
    due_date: string;

    @IsOptional()
    @IsDateString()
    paid_date?: string;

    @IsOptional()
    billing_address?: object;

    @IsOptional()
    @IsNumber()
    payment_method_id?: number;
}
