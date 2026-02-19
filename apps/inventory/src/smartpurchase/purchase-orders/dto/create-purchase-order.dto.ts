import {
    IsString,
    IsOptional,
    IsDateString,
    IsArray,
    ValidateNested,
    Min,
    IsUUID,
    IsNumber
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreatePOItemDto {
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

    @ApiProperty({ description: 'Quantity to order' })
    @IsNumber()
    @Min(1)
    quantity: number;

    @ApiProperty({ description: 'Unit cost' })
    @IsNumber()
    @Min(0)
    unit_cost: number;

    @ApiPropertyOptional({ description: 'Tax amount' })
    @IsOptional()
    @IsNumber()
    @Min(0)
    tax_amount?: number;

    @ApiPropertyOptional({ description: 'Discount amount' })
    @IsOptional()
    @IsNumber()
    @Min(0)
    discount_amount?: number;

    @ApiPropertyOptional({ description: 'Expected delivery date' })
    @IsOptional()
    @IsDateString()
    expected_delivery_date?: string;
    received_quantity?: number;
    id?: string;
}

export class CreatePurchaseOrderDto {
    @ApiProperty({ description: 'Supplier ID', type: String })
    @IsUUID()
    supplier_id: string;

    @ApiPropertyOptional({ description: 'Expected delivery date' })
    @IsOptional()
    @IsDateString()
    expected_delivery_date?: string;

    @ApiPropertyOptional({ description: 'Tax amount' })
    @IsOptional()
    @IsNumber()
    @Min(0)
    tax_amount?: number;

    @ApiPropertyOptional({ description: 'Shipping amount' })
    @IsOptional()
    @IsNumber()
    @Min(0)
    shipping_amount?: number;

    @ApiPropertyOptional({ description: 'Discount amount' })
    @IsOptional()
    @IsNumber()
    @Min(0)
    discount_amount?: number;

    @ApiPropertyOptional({ description: 'Currency ID', type: String })
    @IsOptional()
    @IsUUID()
    currency_id?: string;

    @ApiPropertyOptional({ description: 'Shipping address ID', type: String })
    @IsOptional()
    @IsUUID()
    shipping_address_id?: string;

    @ApiPropertyOptional({ description: 'Location ID', type: String })
    @IsOptional()
    @IsUUID()
    location_id?: string;

    @ApiPropertyOptional({ description: 'Payment terms' })
    @IsOptional()
    @IsString()
    payment_terms?: string;

    @ApiPropertyOptional({ description: 'Notes' })
    @IsOptional()
    @IsString()
    notes?: string;

    @ApiProperty({ description: 'User ID who created the PO', type: String })
    @IsUUID()
    created_by: string;

    @ApiProperty({
        description: 'Purchase order items',
        type: [CreatePOItemDto]
    })
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => CreatePOItemDto)
    items: CreatePOItemDto[];
}
