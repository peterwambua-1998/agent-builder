import {
    IsString,
    IsOptional,
    IsBoolean,
    IsUUID,
    IsNotEmpty,
    MaxLength,
    IsIn
} from 'class-validator';

export class CreateSubscriberPosConfigDto {
    @IsUUID()
    @IsNotEmpty()
    pos_system_id: string;

    @IsUUID()
    @IsNotEmpty()
    subscriber_id: string;

    @IsString()
    @IsOptional()
    @MaxLength(100)
    store_id?: string;

    @IsString()
    @IsOptional()
    @MaxLength(255)
    api_key?: string;

    @IsString()
    @IsOptional()
    @MaxLength(255)
    api_secret?: string;

    @IsString()
    @IsOptional()
    @MaxLength(255)
    api_url?: string;

    @IsString()
    @IsOptional()
    @MaxLength(255)
    webhook_url?: string;

    @IsString()
    @IsOptional()
    @IsIn(['hourly', 'daily', 'weekly', 'manual'])
    sync_frequency?: string;

    @IsBoolean()
    @IsOptional()
    sync_inventory?: boolean;

    @IsBoolean()
    @IsOptional()
    sync_orders?: boolean;

    @IsBoolean()
    @IsOptional()
    sync_customers?: boolean;

    @IsBoolean()
    @IsOptional()
    sync_products?: boolean;

    @IsBoolean()
    @IsOptional()
    is_active?: boolean;
}

export class UpdateSubscriberPosConfigDto {
    @IsString()
    @IsOptional()
    @MaxLength(100)
    store_id?: string;

    @IsString()
    @IsOptional()
    @MaxLength(255)
    api_key?: string;

    @IsString()
    @IsOptional()
    @MaxLength(255)
    api_secret?: string;

    @IsString()
    @IsOptional()
    @MaxLength(255)
    api_url?: string;

    @IsString()
    @IsOptional()
    @MaxLength(255)
    webhook_url?: string;

    @IsString()
    @IsOptional()
    @IsIn(['hourly', 'daily', 'weekly', 'manual'])
    sync_frequency?: string;

    @IsBoolean()
    @IsOptional()
    sync_inventory?: boolean;

    @IsBoolean()
    @IsOptional()
    sync_orders?: boolean;

    @IsBoolean()
    @IsOptional()
    sync_customers?: boolean;

    @IsBoolean()
    @IsOptional()
    sync_products?: boolean;

    @IsBoolean()
    @IsOptional()
    is_active?: boolean;
}
