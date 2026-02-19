import {
    IsString,
    IsOptional,
    IsBoolean,
    IsUUID,
    IsNotEmpty,
    MaxLength
} from 'class-validator';

export class CreatePosProductMappingDto {
    @IsUUID()
    @IsNotEmpty()
    subscriber_pos_config_id: string;

    @IsUUID()
    @IsOptional()
    product_id?: string;

    @IsUUID()
    @IsOptional()
    variant_id?: string;

    @IsString()
    @IsNotEmpty()
    @MaxLength(100)
    pos_product_id: string;

    @IsString()
    @IsOptional()
    @MaxLength(100)
    pos_sku?: string;

    @IsBoolean()
    @IsOptional()
    sync_inventory?: boolean;

    @IsBoolean()
    @IsOptional()
    sync_price?: boolean;
}

export class UpdatePosProductMappingDto {
    @IsUUID()
    @IsOptional()
    product_id?: string;

    @IsUUID()
    @IsOptional()
    variant_id?: string;

    @IsString()
    @IsOptional()
    @MaxLength(100)
    pos_product_id?: string;

    @IsString()
    @IsOptional()
    @MaxLength(100)
    pos_sku?: string;

    @IsBoolean()
    @IsOptional()
    sync_inventory?: boolean;

    @IsBoolean()
    @IsOptional()
    sync_price?: boolean;
}

export class SyncAllProductMappingsDto {
    @IsString()
    @IsUUID()
    userId: string; // Add this if userId should be in the request body

    @IsString()
    @IsUUID()
    projectId: string;

    @IsOptional()
    @IsString()
    @IsUUID()
    subscriberPosConfigId?: string;
}
