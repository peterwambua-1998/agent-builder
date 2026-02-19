import {
    IsString,
    IsOptional,
    IsArray,
    ValidateNested,
    Min,
    IsDateString,
    IsUUID,
    IsInt
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateReceiptItemDto {
    @ApiProperty({ description: 'PO item ID (UUID)' })
    @IsUUID()
    po_item_id: string;

    @ApiProperty({ description: 'Quantity received' })
    @IsInt()
    @Min(1)
    quantity_received: number;

    @ApiPropertyOptional({ description: 'Quantity rejected' })
    @IsOptional()
    @IsInt()
    @Min(0)
    quantity_rejected?: number;

    @ApiPropertyOptional({ description: 'Rejection reason' })
    @IsOptional()
    @IsString()
    rejection_reason?: string;

    @ApiPropertyOptional({ description: 'Lot number' })
    @IsOptional()
    @IsString()
    lot_number?: string;

    @ApiPropertyOptional({ description: 'Expiry date' })
    @IsOptional()
    @IsDateString()
    expiry_date?: string;
}

export class CreateReceiptDto {
    @ApiProperty({ description: 'Purchase order ID (UUID)' })
    @IsUUID()
    po_id: string;

    @ApiProperty({ description: 'Project ID (UUID)' })
    @IsUUID()
    projectId: string;

    @ApiPropertyOptional({ description: 'Receipt date' })
    @IsOptional()
    @IsDateString()
    receipt_date?: string;

    @ApiProperty({ description: 'User ID who received the items (UUID)' })
    @IsUUID()
    received_by: string;

    @ApiProperty({ description: 'Location Id (UUID)' })
    @IsUUID()
    location_id: string;

    @ApiPropertyOptional({ description: 'Notes' })
    @IsOptional()
    @IsString()
    notes?: string;

    @ApiProperty({ description: 'Receipt items', type: [CreateReceiptItemDto] })
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => CreateReceiptItemDto)
    items: CreateReceiptItemDto[];
}
