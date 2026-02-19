import {
    IsString,
    IsNumber,
    IsOptional,
    IsNotEmpty,
    Min
} from 'class-validator';

export class CreatePOShippingDto {
    @IsNotEmpty()
    @IsString()
    companyName: string;

    @IsNotEmpty()
    @IsNumber()
    @Min(0)
    price: number;

    @IsOptional()
    @IsString()
    description?: string;
}
