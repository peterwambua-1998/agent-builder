import {
    IsString,
    IsUUID,
    IsOptional,
    IsBoolean,
    IsNumber
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { registerDecorator, ValidationOptions } from 'class-validator';

export function IsUUIDFormat(validationOptions?: ValidationOptions) {
    return function (object: object, propertyName: string) {
        registerDecorator({
            name: 'isUUIDFormat',
            target: object.constructor,
            propertyName: propertyName,
            options: validationOptions,
            validator: {
                validate(value: any) {
                    // Check if it matches UUID format (8-4-4-4-12 hex digits)
                    const uuidRegex =
                        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
                    return typeof value === 'string' && uuidRegex.test(value);
                },
                defaultMessage() {
                    return 'projectId must be in UUID format';
                }
            }
        });
    };
}

export class CreateCategoryDto {
    @ApiProperty({ description: 'Category name' })
    @IsString()
    categoryName: string;

    @ApiProperty({ description: 'Project ID this category belongs to' })
    @IsUUIDFormat() // Changed from @IsUUID('all') to @IsUUID()
    projectId: string;

    @ApiProperty({ description: 'User ID this category belongs to' })
    @IsUUIDFormat() // Changed from @IsUUID('all') to @IsUUID()
    userId: string;

    @ApiPropertyOptional({
        description: 'Parent category ID for hierarchical structure'
    })
    @IsUUIDFormat()
    @IsOptional()
    parentId?: string;

    @ApiPropertyOptional({ description: 'Category level in hierarchy' })
    @IsNumber()
    @IsOptional()
    level?: number;

    @ApiProperty({ description: 'URL-friendly slug' })
    @IsString()
    slug: string;

    @ApiPropertyOptional({ description: 'Category description' })
    @IsString()
    @IsOptional()
    description?: string;

    @ApiPropertyOptional({ description: 'Category image URL' })
    @IsString()
    @IsOptional()
    imageUrl?: string;

    @ApiPropertyOptional({ description: 'SEO meta title' })
    @IsString()
    @IsOptional()
    metaTitle?: string;

    @ApiPropertyOptional({ description: 'SEO meta description' })
    @IsString()
    @IsOptional()
    metaDescription?: string;

    @ApiPropertyOptional({ description: 'Whether the category is active' })
    @IsBoolean()
    @IsOptional()
    isActive?: boolean;
}
