import {
    IsString,
    IsNumber,
    IsOptional,
    IsUUID,
    IsObject
} from 'class-validator';

export class InitiateStripePaymentDto {
    @IsNumber()
    amount: number;

    @IsString()
    currency: string;

    @IsUUID()
    invoiceId: string;

    @IsOptional()
    @IsString()
    description?: string;

    @IsOptional()
    @IsObject()
    customer?: {
        email: string;
        name?: string;
    };

    @IsOptional()
    @IsString()
    successUrl?: string;

    @IsOptional()
    @IsString()
    cancelUrl?: string;

    @IsOptional()
    @IsUUID()
    accountId?: string;
}
