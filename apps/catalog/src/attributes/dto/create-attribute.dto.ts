import {
    IsString,
    IsUUID,
    IsOptional,
    IsBoolean,
    IsNumber,
    IsEnum
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

enum AttributeType {
    TEXT = 'text',
    NUMBER = 'number',
    BOOLEAN = 'boolean',
    DATE = 'date',
    SELECT = 'select',
    MULTISELECT = 'multiselect',
    COLOR = 'color'
}

export class CreateAttributeDto {
    @ApiProperty({ description: 'Project ID this attribute belongs to' })
    @IsUUID()
    projectId: string;

    @ApiProperty({ description: 'User ID this attribute belongs to' })
    @IsUUID()
    userId: string;

    @ApiPropertyOptional({ description: 'Attribute group ID' })
    @IsUUID()
    @IsOptional()
    groupId?: string;

    @ApiProperty({ description: 'Attribute name (internal)' })
    @IsString()
    attributeName: string;

    @ApiProperty({ description: 'Display name shown to users' })
    @IsString()
    displayName: string;

    @ApiProperty({ description: 'Attribute type', enum: AttributeType })
    @IsEnum(AttributeType)
    type: AttributeType;

    @ApiPropertyOptional({ description: 'Attribute description' })
    @IsString()
    @IsOptional()
    description?: string;

    @ApiPropertyOptional({ description: 'Whether this attribute is required' })
    @IsBoolean()
    @IsOptional()
    isRequired?: boolean;

    @ApiPropertyOptional({
        description: 'Whether this attribute can be used in filters'
    })
    @IsBoolean()
    @IsOptional()
    isFilterable?: boolean;

    @ApiPropertyOptional({
        description: 'Whether this attribute can be used in comparisons'
    })
    @IsBoolean()
    @IsOptional()
    isComparable?: boolean;

    @ApiPropertyOptional({
        description: 'Whether this attribute is visible on the frontend'
    })
    @IsBoolean()
    @IsOptional()
    isVisibleOnFrontend?: boolean;

    @ApiPropertyOptional({ description: 'Display order' })
    @IsNumber()
    @IsOptional()
    displayOrder?: number;
}
