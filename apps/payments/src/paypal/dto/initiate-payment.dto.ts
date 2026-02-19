import {
    IsString,
    IsNumber,
    IsOptional,
    IsUUID,
    IsObject,
    IsArray
} from 'class-validator';

export class InitiatePaypalPaymentDto {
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
    @IsArray()
    items?: Array<{
        name: string;
        quantity: number;
        price: number;
        description?: string;
    }>;

    @IsOptional()
    @IsUUID()
    accountId?: string;
}
