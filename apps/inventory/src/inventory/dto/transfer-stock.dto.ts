import {
    IsNotEmpty,
    IsNumber,
    IsOptional,
    IsString,
    IsUUID,
    Min
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class TransferStockDto {
    @ApiProperty({ description: 'Product variant ID' })
    @IsUUID()
    @IsNotEmpty()
    variant_id: string;

    @ApiProperty({ description: 'Source location ID' })
    @IsUUID()
    @IsNotEmpty()
    from_location_id: string;

    @ApiProperty({ description: 'Destination location ID' })
    @IsUUID()
    @IsNotEmpty()
    to_location_id: string;

    @ApiProperty({ description: 'Quantity to transfer' })
    @IsNumber()
    @Min(0.001)
    @Type(() => Number)
    quantity: number;

    @ApiPropertyOptional({ description: 'Reason for transfer' })
    @IsString()
    @IsOptional()
    reason?: string;
}
