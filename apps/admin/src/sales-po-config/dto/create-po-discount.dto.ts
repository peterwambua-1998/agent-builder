import {
    IsString,
    IsNumber,
    IsEnum,
    IsOptional,
    IsNotEmpty,
    Min
} from 'class-validator';

export class CreatePODiscountDto {
    @IsNotEmpty()
    @IsEnum(['amount', 'percentage'])
    calculationType: 'amount' | 'percentage';

    @IsNotEmpty()
    @IsNumber()
    @Min(0)
    value: number;

    @IsOptional()
    @IsString()
    description?: string;
}
