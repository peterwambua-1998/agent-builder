import {
    IsString,
    IsUUID,
    IsOptional,
    IsBoolean,
    IsNumber
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateAttributeGroupDto {
    @ApiProperty({ description: 'Project ID this attribute group belongs to' })
    projectId: string;

    @ApiProperty({ description: 'Attribute group name' })
    @IsString()
    attributeGroupName: string;

    @ApiPropertyOptional({ description: 'Attribute group description' })
    @IsString()
    @IsOptional()
    description?: string;

    @ApiPropertyOptional({
        description: 'Whether attributes in this group are required'
    })
    @IsBoolean()
    @IsOptional()
    isRequired?: boolean;

    @ApiPropertyOptional({ description: 'Display order' })
    @IsNumber()
    @IsOptional()
    displayOrder?: number;
}
