import {
    IsString,
    IsUUID,
    IsOptional,
    IsNumber,
    IsBoolean
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateProductImageDto {
    @ApiProperty({ description: 'Product ID this image belongs to' })
    @IsUUID()
    productId: string;

    @ApiPropertyOptional({ description: 'Variant ID this image belongs to' })
    @IsUUID()
    @IsOptional()
    variantId?: string;

    @ApiProperty({ description: 'Image URL' })
    @IsString()
    imageUrl: string;

    @ApiPropertyOptional({ description: 'Alternative text for accessibility' })
    @IsString()
    @IsOptional()
    altText?: string;

    @ApiPropertyOptional({ description: 'Sort order for display' })
    @IsNumber()
    @IsOptional()
    sortOrder?: number;

    @ApiPropertyOptional({ description: 'Whether this is the primary image' })
    @IsBoolean()
    @IsOptional()
    isPrimary?: boolean;
}
