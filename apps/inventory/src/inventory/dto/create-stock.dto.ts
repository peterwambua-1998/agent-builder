import { IsNotEmpty, IsNumber, IsOptional, IsUUID, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class CreateStockDto {
    @ApiProperty({ description: 'Product variant ID' })
    @IsUUID()
    @IsNotEmpty()
    variant_id: string;

    @ApiProperty({ description: 'Location ID' })
    @IsUUID()
    @IsNotEmpty()
    location_id: string;

    @ApiProperty({ description: 'Stock quantity' })
    @IsNumber()
    @Min(0)
    @Type(() => Number)
    quantity: number;

    @ApiPropertyOptional({ description: 'Reserved quantity' })
    @IsNumber()
    @Min(0)
    @IsOptional()
    @Type(() => Number)
    reservedQuantity?: number;
}
