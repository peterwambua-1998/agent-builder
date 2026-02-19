import {
    IsString,
    IsOptional,
    IsNumber,
    IsUUID,
    IsNotEmpty,
    MaxLength,
    IsIn,
    IsDateString
} from 'class-validator';

export class CreatePosInventorySyncDto {
    @IsUUID()
    @IsNotEmpty()
    subscriber_pos_config_id: string;

    @IsUUID()
    @IsOptional()
    variant_id?: string;

    @IsString()
    @IsNotEmpty()
    @MaxLength(100)
    pos_product_id: string;

    @IsString()
    @IsNotEmpty()
    @IsIn(['inbound', 'outbound'])
    sync_direction: string;

    @IsNumber()
    @IsOptional()
    previous_quantity?: number;

    @IsNumber()
    @IsOptional()
    new_quantity?: number;

    @IsString()
    @IsOptional()
    @IsIn(['Pending', 'Processing', 'Completed', 'Failed'])
    sync_status?: string;

    @IsString()
    @IsOptional()
    error_message?: string;
}

export class UpdatePosInventorySyncDto {
    @IsNumber()
    @IsOptional()
    previous_quantity?: number;

    @IsNumber()
    @IsOptional()
    new_quantity?: number;

    @IsString()
    @IsOptional()
    @IsIn(['Pending', 'Processing', 'Completed', 'Failed'])
    sync_status?: string;

    @IsString()
    @IsOptional()
    error_message?: string;

    @IsDateString()
    @IsOptional()
    synced_at?: string;
}
