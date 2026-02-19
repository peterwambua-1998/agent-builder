import { ApiProperty } from '@nestjs/swagger';
import {
    IsString,
    IsNotEmpty,
    IsOptional,
    IsIn,
    IsUUID
} from 'class-validator';

export class CreateSkillCategoryDto {
    @ApiProperty({
        description: 'Project ID',
        example: '123e4567-e89b-12d3-a456-426614174000'
    })
    @IsUUID()
    @IsNotEmpty()
    projectId: string;

    @ApiProperty({ description: 'Category name', example: 'Technical Skills' })
    @IsString()
    @IsNotEmpty()
    name: string;

    @ApiProperty({
        description: 'Category description',
        example: 'Skills related to technical expertise',
        required: false
    })
    @IsString()
    @IsOptional()
    description?: string;

    @ApiProperty({
        description: 'Category status',
        enum: ['active', 'inactive'],
        default: 'active',
        required: false
    })
    @IsOptional()
    @IsIn(['active', 'inactive'])
    status?: 'active' | 'inactive';
}
