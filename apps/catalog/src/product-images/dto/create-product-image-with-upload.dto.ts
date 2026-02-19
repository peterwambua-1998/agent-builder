import {
    IsUUID,
    IsOptional,
    IsNumber,
    IsBoolean,
    IsString
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';

export class CreateProductImageWithUploadDto {
    @ApiProperty({ description: 'Product ID this image belongs to' })
    @IsUUID()
    productId: string;

    @ApiPropertyOptional({ description: 'Variant ID this image belongs to' })
    @IsUUID()
    @IsOptional()
    variantId?: string;

    @ApiPropertyOptional({ description: 'Alternative text for accessibility' })
    @IsString()
    @IsOptional()
    altText?: string;

    @ApiPropertyOptional({ description: 'Sort order for display' })
    @Transform(({ value }) => Number.parseInt(value))
    @IsNumber()
    @IsOptional()
    sortOrder?: number;

    @ApiPropertyOptional({ description: 'Whether this is the primary image' })
    @Transform(({ value }) => value === 'true' || value === true)
    @IsBoolean()
    @IsOptional()
    isPrimary?: boolean;

    @ApiProperty({
        type: 'string',
        format: 'binary',
        description: 'Image file to upload'
    })
    file: any;
}
