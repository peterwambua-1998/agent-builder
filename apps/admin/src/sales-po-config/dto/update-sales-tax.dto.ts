import { IsString, IsNumber, IsOptional, Min, Max } from 'class-validator';

export class UpdateSalesTaxDto {
    @IsOptional()
    @IsString()
    taxType?: string;

    @IsOptional()
    @IsNumber()
    @Min(0)
    @Max(100)
    percentage?: number;

    @IsOptional()
    @IsString()
    description?: string;
}
