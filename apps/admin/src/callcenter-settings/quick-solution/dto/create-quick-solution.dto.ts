import { IsString, IsNotEmpty, MinLength, MaxLength, IsBoolean, IsOptional } from 'class-validator';

export class CreateQuickSolutionDto {
    @IsString()
    @IsNotEmpty()
    @MinLength(3)
    @MaxLength(255)
    title: string;

    @IsString()
    @IsNotEmpty()
    @MinLength(10)
    content: string;

    @IsString()
    @IsNotEmpty()
    @MaxLength(100)
    categoryId: string;

    
    @IsBoolean()
    @IsOptional()
    status?: boolean;
}
