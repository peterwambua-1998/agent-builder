import {
    IsString,
    IsEmail,
    IsOptional,
    IsNumber,
    IsBoolean,
    Min,
    Max
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateSupplierDto {
    @ApiProperty({ description: 'Supplier name' })
    @IsString()
    name: string;

    @ApiProperty({ description: 'Unique supplier code' })
    @IsString()
    supplier_code: string;

    @ApiPropertyOptional({ description: 'Contact person name' })
    @IsOptional()
    @IsString()
    contact_person?: string;

    @ApiPropertyOptional({ description: 'Phone number' })
    @IsOptional()
    @IsString()
    phone?: string;

    @ApiPropertyOptional({ description: 'Email address' })
    @IsOptional()
    @IsEmail()
    email?: string;

    @ApiPropertyOptional({ description: 'Address' })
    @IsOptional()
    @IsString()
    address?: string;

    @ApiPropertyOptional({ description: 'Tax ID' })
    @IsOptional()
    @IsString()
    tax_id?: string;

    @ApiPropertyOptional({ description: 'Payment terms' })
    @IsOptional()
    @IsString()
    payment_terms?: string;

    @ApiPropertyOptional({ description: 'Lead time in days' })
    @IsOptional()
    @IsNumber()
    @Min(0)
    lead_time?: number;

    @ApiPropertyOptional({ description: 'Minimum order value' })
    @IsOptional()
    @IsNumber()
    @Min(0)
    minimum_order_value?: number;

    @ApiPropertyOptional({ description: 'Performance rating (1-5)' })
    @IsOptional()
    @IsNumber()
    @Min(1)
    @Max(5)
    performance_rating?: number;

    @ApiPropertyOptional({ description: 'Is supplier active' })
    @IsOptional()
    @IsBoolean()
    is_active?: boolean;
}
