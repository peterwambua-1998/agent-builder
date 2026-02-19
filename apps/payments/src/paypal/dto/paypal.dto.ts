import {
    IsString,
    IsNumber,
    IsOptional,
    IsUUID,
    IsBoolean,
    IsEnum,
    IsObject,
    IsArray
} from 'class-validator';
import { Type } from 'class-transformer';
import { ValidateNested } from 'class-validator';

class PaypalCustomerDto {
    @IsString()
    email: string;

    @IsOptional()
    @IsString()
    name?: string;
}

class PaypalItemDto {
    @IsString()
    name: string;

    @IsNumber()
    quantity: number;

    @IsNumber()
    price: number;

    @IsOptional()
    @IsString()
    description?: string;
}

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
    @ValidateNested()
    @Type(() => PaypalCustomerDto)
    customer?: PaypalCustomerDto;

    @IsOptional()
    @IsString()
    successUrl?: string;

    @IsOptional()
    @IsString()
    cancelUrl?: string;

    @IsOptional()
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => PaypalItemDto)
    items?: PaypalItemDto[];
}

// Modified SetupPaypalDto for updating non-sensitive info after OAuth
export class SetupPaypalDto {
    @IsOptional()
    @IsString()
    accountName?: string;

    @IsOptional()
    @IsBoolean()
    isDefault?: boolean;

    @IsOptional() // Webhook ID can still be manually set/updated if not automated
    @IsString()
    webhookId?: string;
}

// DTO for initiating PayPal OAuth flow
export class InitiatePaypalAuthDto {
    @IsString()
    redirectUri: string; // The URL PayPal redirects back to (your API Gateway callback)
}

// DTO for completing PayPal OAuth flow
export class CompletePaypalAuthDto {
    @IsString()
    code: string; // Authorization code from PayPal

    @IsString()
    state: string; // State parameter for CSRF protection
}
