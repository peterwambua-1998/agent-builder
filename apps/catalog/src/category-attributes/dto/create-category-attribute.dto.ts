import { IsUUID, IsBoolean, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateCategoryAttributeDto {
    @ApiProperty({ description: 'Category ID' })
    @IsUUID()
    categoryId: string;

    @ApiProperty({ description: 'Attribute ID' })
    @IsUUID()
    attributeId: string;

    @ApiPropertyOptional({
        description:
            'Whether this attribute is required for products in this category'
    })
    @IsBoolean()
    @IsOptional()
    isRequired?: boolean;

    @ApiPropertyOptional({
        description: 'Whether this attribute can be used for product variants'
    })
    @IsBoolean()
    @IsOptional()
    isVariant?: boolean;
}
