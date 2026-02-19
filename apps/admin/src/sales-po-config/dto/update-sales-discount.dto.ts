import { IsString, IsNumber, IsEnum, IsOptional, Min } from 'class-validator';

export class UpdateSalesDiscountDto {
    @IsOptional()
    @IsEnum(['amount', 'percentage'])
    calculationType?: 'amount' | 'percentage';

    @IsOptional()
    @IsNumber()
    @Min(0)
    value?: number;

    @IsOptional()
    @IsString()
    description?: string;
}
