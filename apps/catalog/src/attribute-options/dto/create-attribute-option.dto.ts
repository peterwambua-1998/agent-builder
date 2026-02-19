import { IsString, IsUUID, IsOptional, IsNumber } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateAttributeOptionDto {
    @ApiProperty({ description: 'Attribute ID this option belongs to' })
    @IsUUID()
    attributeId: string;

    @ApiProperty({ description: 'Option value (internal)' })
    @IsString()
    value: string;

    @ApiProperty({ description: 'Display name shown to users' })
    @IsString()
    displayName: string;

    @ApiPropertyOptional({
        description: 'Color hex code (for color attributes)'
    })
    @IsString()
    @IsOptional()
    colorHex?: string;

    @ApiPropertyOptional({
        description: 'Image URL (for image swatch attributes)'
    })
    @IsString()
    @IsOptional()
    imageUrl?: string;

    @ApiPropertyOptional({ description: 'Display order' })
    @IsNumber()
    @IsOptional()
    displayOrder?: number;
}
