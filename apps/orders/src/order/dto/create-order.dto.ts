import {
    IsUUID,
    IsOptional,
    IsString,
    IsArray,
    ValidateNested,
    IsNumber,
    IsBoolean,
    IsEmail,
    IsEnum
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateOrderItemDto {
    @IsUUID()
    variantId: string;

    @IsNumber()
    quantity: number;

    @IsUUID()
    inventoryStockId: string;

    @IsOptional()
    @IsString()
    startDate?: string;

    @IsOptional()
    @IsString()
    endDate?: string;
}

export class NewContactDto {
    @IsString()
    name: string;

    @IsOptional()
    @IsString()
    phone?: string;

    @IsOptional()
    @IsEmail()
    email?: string;

    @IsOptional()
    @IsString()
    physicalAddress?: string;

    @IsOptional()
    @IsString()
    preferredContactChannel?: string;

    @IsOptional()
    @IsString()
    lastInteractionDate?: string;

    @IsOptional()
    @IsEnum(['phone', 'email', 'website'])
    source?: 'phone' | 'email' | 'website';
}

export class CreateOrderDto {
    @IsOptional()
    @IsUUID()
    clientId?: string;

    @IsOptional()
    @IsUUID()
    contactId?: string;

    @IsOptional()
    @ValidateNested()
    @Type(() => NewContactDto)
    newContact?: NewContactDto;

    @IsOptional()
    @IsString()
    sourceId?: string;

    @IsOptional()
    @IsNumber()
    shippingMethodId?: number;

    @IsOptional()
    shippingDetails?: object;

    @IsOptional()
    @IsString()
    notes?: string;

    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => CreateOrderItemDto)
    items: CreateOrderItemDto[];

    @IsOptional()
    @IsBoolean()
    generateInvoice?: boolean = true;
}
