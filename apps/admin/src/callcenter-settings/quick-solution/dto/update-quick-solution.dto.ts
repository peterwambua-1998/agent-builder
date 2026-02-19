import { IsString, IsOptional, MinLength, MaxLength, IsBoolean } from 'class-validator';

export class UpdateQuickSolutionDto {
    @IsString()
    @IsOptional()
    @MinLength(3)
    @MaxLength(255)
    title?: string;

    @IsString()
    @IsOptional()
    @MinLength(10)
    content?: string;

    @IsString()
    @IsOptional()
    @MaxLength(100)
    categoryId?: string;

    
    @IsBoolean()
    @IsOptional()
    status?: boolean;
}
