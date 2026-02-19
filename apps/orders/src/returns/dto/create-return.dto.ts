import {
    IsUUID,
    IsString,
    IsArray,
    ValidateNested,
    IsNumber,
    IsOptional
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateReturnItemDto {
    @IsUUID()
    orderItemId: string;

    @IsNumber()
    quantity: number;

    @IsOptional()
    @IsString()
    reason?: string;
}

export class CreateReturnDto {
    @IsOptional()
    @IsUUID()
    clientId?: string;

    @IsString()
    reason: string;

    @IsOptional()
    @IsString()
    notes?: string;

    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => CreateReturnItemDto)
    items: CreateReturnItemDto[];
}
