import {
    IsEnum,
    IsString,
    IsOptional,
    IsArray,
    ValidateNested,
    IsUUID,
    IsInt,
    Min
} from 'class-validator';
import { Type } from 'class-transformer';

export enum ConversionOutcome {
    WON = 'WON',
    LOST = 'LOST'
}

export class ConversionOrderItem {
    @IsUUID()
    productId: string;

    @IsUUID()
    variantId: string;

    @IsUUID()
    inventoryStockId: string;

    @IsInt()
    @Min(1)
    quantity: number;
}

export class ConvertLeadDto {
    @IsEnum(ConversionOutcome)
    outcome: ConversionOutcome;

    @IsOptional()
    @IsString()
    notes?: string;

    @IsOptional()
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => ConversionOrderItem)
    items?: ConversionOrderItem[];

    @IsOptional()
    @IsInt()
    @Min(0)
    subtotal?: number;

    @IsOptional()
    @IsInt()
    @Min(0)
    vatAmount?: number;

    @IsOptional()
    @IsInt()
    @Min(0)
    discountAmount?: number;

    @IsOptional()
    @IsInt()
    @Min(0)
    totalAmount?: number;

    @IsOptional()
    @IsInt()
    @Min(0)
    shippingAmount?: number;
}
