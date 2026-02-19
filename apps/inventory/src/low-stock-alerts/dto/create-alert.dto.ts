import {
    IsBoolean,
    IsEmail,
    IsNotEmpty,
    IsNumber,
    IsOptional,
    IsUUID,
    Min
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class CreateAlertDto {
    @ApiProperty({ description: 'Product variant ID' })
    @IsUUID()
    @IsNotEmpty()
    variant_id: string;

    @ApiProperty({ description: 'Threshold quantity' })
    @IsNumber()
    @Min(0)
    @Type(() => Number)
    threshold: number;

    @ApiPropertyOptional({ description: 'Is alert active' })
    @IsBoolean()
    @IsOptional()
    active?: boolean;

    @ApiPropertyOptional({ description: 'Email to notify' })
    @IsEmail()
    @IsOptional()
    notification_email?: string;
}
