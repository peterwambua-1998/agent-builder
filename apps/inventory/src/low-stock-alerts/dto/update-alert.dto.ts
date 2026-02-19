import { IsBoolean, IsEmail, IsNumber, IsOptional, Min } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class UpdateAlertDto {
    @ApiPropertyOptional({ description: 'Threshold quantity' })
    @IsNumber()
    @Min(0)
    @IsOptional()
    @Type(() => Number)
    threshold?: number;

    @ApiPropertyOptional({ description: 'Is alert active' })
    @IsBoolean()
    @IsOptional()
    active?: boolean;

    @ApiPropertyOptional({ description: 'Email to notify' })
    @IsEmail()
    @IsOptional()
    notification_email?: string;

    @ApiPropertyOptional({ description: 'Reset notification status' })
    @IsBoolean()
    @IsOptional()
    reset_notification?: boolean;
}
