import {
    IsString,
    IsUUID,
    IsOptional,
    IsNumber,
    IsBoolean,
    IsDate
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class CreateVariantAttributeValueDto {
    @ApiProperty({ description: 'Variant ID this attribute value belongs to' })
    @IsUUID()
    variantId: string;

    @ApiProperty({ description: 'Attribute ID' })
    @IsUUID()
    attributeId: string;

    @ApiPropertyOptional({
        description: 'Attribute option ID (for select/multiselect attributes)'
    })
    @IsUUID()
    @IsOptional()
    attributeOptionId?: string;

    @ApiPropertyOptional({ description: 'Text value (for text attributes)' })
    @IsString()
    @IsOptional()
    textValue?: string;

    @ApiPropertyOptional({
        description: 'Number value (for number attributes)'
    })
    @IsNumber()
    @IsOptional()
    numberValue?: number;

    @ApiPropertyOptional({
        description: 'Boolean value (for boolean attributes)'
    })
    @IsBoolean()
    @IsOptional()
    booleanValue?: boolean;

    @ApiPropertyOptional({ description: 'Date value (for date attributes)' })
    @IsDate()
    @Type(() => Date)
    @IsOptional()
    dateValue?: Date;
}
