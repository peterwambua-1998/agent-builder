import {
    IsString,
    IsUUID,
    IsOptional,
    IsNumber,
    IsBoolean,
    IsEnum
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

enum VariantStatus {
    ACTIVE = 'active',
    INACTIVE = 'inactive',
    OUT_OF_STOCK = 'out_of_stock'
}

export class CreateProductVariantDto {
    @ApiProperty({ description: 'Product ID this variant belongs to' })
    @IsUUID()
    productId: string;

    @ApiProperty({ description: 'Stock keeping unit' })
    @IsString()
    sku: string;

    @ApiProperty({ description: 'Variant name' })
    @IsString()
    name: string;

    @ApiPropertyOptional({
        description: 'Price adjustment from base product price'
    })
    @IsNumber()
    @IsOptional()
    priceAdjustment?: number;

    @ApiPropertyOptional({
        description: 'Low stock threshold for notifications'
    })
    @IsNumber()
    @IsOptional()
    lowStockThreshold?: number;

    @ApiPropertyOptional({
        description: 'Weight adjustment from base product weight'
    })
    @IsNumber()
    @IsOptional()
    weightAdjustment?: number;

    @ApiPropertyOptional({ description: 'Whether this is the default variant' })
    @IsBoolean()
    @IsOptional()
    isDefault?: boolean;

    @ApiPropertyOptional({ description: 'Main image URL for this variant' })
    @IsString()
    @IsOptional()
    imageUrl?: string;

    @ApiProperty({
        description: 'Variant status',
        enum: VariantStatus,
        default: VariantStatus.ACTIVE
    })
    @IsEnum(VariantStatus)
    status: VariantStatus;
}
