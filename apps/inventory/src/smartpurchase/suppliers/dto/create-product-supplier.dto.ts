import {
    IsNumber,
    IsString,
    IsOptional,
    IsBoolean,
    Min,
    IsUUID
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateProductSupplierDto {
    @ApiProperty({
        description: 'Product ID from catalog service',
        type: String
    })
    @IsUUID()
    product_id: string;

    @ApiProperty({ description: 'Project ID', type: String })
    @IsUUID()
    projectId: string;

    @ApiProperty({
        description: 'Variant ID from catalog service',
        type: String
    })
    @IsUUID()
    variant_id: string;

    @ApiProperty({ description: 'Supplier ID', type: String })
    @IsUUID()
    supplier_id: string;

    // @ApiPropertyOptional({ description: "Supplier product code" })
    // @IsOptional()
    // @IsString()
    // supplier_product_code?: string;

    @ApiProperty({ description: 'Cost price' })
    @IsNumber()
    @Min(0)
    cost_price: number;

    @ApiPropertyOptional({ description: 'Currency ID', type: String })
    @IsOptional()
    @IsUUID()
    currency_id?: string;

    @ApiPropertyOptional({ description: 'Minimum order quantity' })
    @IsOptional()
    @IsNumber()
    @Min(1)
    moq?: number;

    @ApiPropertyOptional({ description: 'Is primary supplier' })
    @IsOptional()
    @IsBoolean()
    is_primary?: boolean;

    @ApiPropertyOptional({ description: 'Lead time in days' })
    @IsOptional()
    @IsNumber()
    @Min(0)
    lead_time?: number;
}
