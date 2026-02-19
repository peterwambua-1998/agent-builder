import {
    IsString,
    IsNumber,
    IsOptional,
    IsUUID,
    IsEmail
} from 'class-validator';

export class InitiatePaystackPaymentDto {
    @IsNumber()
    amount: number;

    @IsEmail()
    email: string;

    @IsUUID()
    invoiceId: string;

    @IsOptional()
    @IsString()
    description?: string;

    @IsOptional()
    @IsString()
    name?: string;

    @IsOptional()
    @IsString()
    phone?: string;

    @IsOptional()
    @IsString()
    currency?: string;

    @IsOptional()
    @IsString()
    callbackUrl?: string;

    @IsOptional()
    @IsUUID()
    accountId?: string;
    
}

