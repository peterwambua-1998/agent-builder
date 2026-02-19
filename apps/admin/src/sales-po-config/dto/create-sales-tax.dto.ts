import {
    IsString,
    IsNumber,
    IsOptional,
    IsNotEmpty,
    Min,
    Max
} from 'class-validator';

export class CreateSalesTaxDto {
    @IsNotEmpty()
    @IsString()
    taxType: string;

    @IsNotEmpty()
    @IsNumber()
    @Min(0)
    @Max(100)
    percentage: number;

    @IsOptional()
    @IsString()
    description?: string;
}
