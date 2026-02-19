import { IsString, IsNumber, IsOptional, Min } from 'class-validator';

export class UpdateSalesShippingDto {
    @IsOptional()
    @IsString()
    companyName?: string;

    @IsOptional()
    @IsNumber()
    @Min(0)
    price?: number;

    @IsOptional()
    @IsString()
    description?: string;
}
