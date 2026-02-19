import {
    IsNotEmpty,
    IsNumber,
    IsOptional,
    IsString,
    IsUUID
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class AdjustStockDto {
    @ApiProperty({ description: 'Product variant ID' })
    @IsUUID()
    @IsNotEmpty()
    variant_id: string;

    @ApiProperty({ description: 'Location ID' })
    @IsUUID()
    @IsNotEmpty()
    location_id: string;

    @ApiProperty({ description: 'Adjustment quantity' })
    @IsNumber()
    @Type(() => Number)
    adjustment: number;

    @ApiPropertyOptional({ description: 'Reason for adjustment' })
    @IsString()
    @IsOptional()
    reason?: string;

    @ApiPropertyOptional({ description: 'Reference ID' })
    @IsUUID()
    @IsOptional()
    reference_id?: string;

    @ApiPropertyOptional({ description: 'Reference type' })
    @IsString()
    @IsOptional()
    reference_type?: string;

    @IsNumber()
    @Type(() => Number)
    @IsOptional()
    reservedQuantity?: number;

    @ApiPropertyOptional({
        description:
            'Purchase order number incase reference type is purchase order'
    })
    @IsString()
    @IsOptional()
    poNumber?: string;

    @ApiPropertyOptional({
        description:
            'Purchase order number incase reference type is purchase order'
    })
    @IsString()
    @IsOptional()
    orderNumber?: string;
}
