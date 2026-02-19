import {
    IsString,
    IsOptional,
    IsUUID,
    IsNotEmpty,
    MaxLength,
    IsIn,
    IsObject,
    IsDateString
} from 'class-validator';

export class CreatePosOrderSyncDto {
    @IsUUID()
    @IsNotEmpty()
    subscriber_pos_config_id: string;

    @IsUUID()
    @IsOptional()
    order_id?: string;

    @IsString()
    @IsNotEmpty()
    @MaxLength(100)
    pos_order_id: string;

    @IsString()
    @IsNotEmpty()
    @IsIn(['inbound', 'outbound'])
    sync_direction: string;

    @IsString()
    @IsOptional()
    @IsIn(['Pending', 'Processing', 'Completed', 'Failed'])
    sync_status?: string;

    @IsString()
    @IsOptional()
    error_message?: string;

    @IsObject()
    @IsOptional()
    sync_data?: any;
}

export class UpdatePosOrderSyncDto {
    @IsUUID()
    @IsOptional()
    order_id?: string;

    @IsString()
    @IsOptional()
    @IsIn(['Pending', 'Processing', 'Completed', 'Failed'])
    sync_status?: string;

    @IsString()
    @IsOptional()
    error_message?: string;

    @IsObject()
    @IsOptional()
    sync_data?: any;

    @IsDateString()
    @IsOptional()
    synced_at?: string;
}
