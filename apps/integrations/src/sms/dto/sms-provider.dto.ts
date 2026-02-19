import {
    IsString,
    IsEnum,
    IsOptional,
    IsBoolean,
    IsObject,
    IsUUID
} from 'class-validator';
import { SMSProviderType } from '../entities/sms-provider.entity';

export class CreateSmsProviderDto {
    @IsEnum(SMSProviderType)
    provider_type: SMSProviderType;

    @IsString()
    api_key: string;

    @IsOptional()
    @IsString()
    api_secret?: string;

    @IsOptional()
    @IsString()
    account_sid?: string;

    @IsOptional()
    @IsString()
    auth_token?: string;

    @IsOptional()
    @IsString()
    sender_id?: string;

    @IsOptional()
    @IsString()
    username?: string;

    @IsOptional()
    @IsString()
    from_number?: string;

    @IsOptional()
    @IsBoolean()
    is_primary?: boolean;

    @IsOptional()
    @IsObject()
    additional_config?: Record<string, any>;

    // ➕ Added
    @IsOptional()
    @IsUUID()
    userId?: string;

    @IsOptional()
    @IsUUID()
    projectId?: string;
}

export class UpdateSmsProviderDto {
    @IsOptional()
    @IsString()
    api_key?: string;

    @IsOptional()
    @IsString()
    api_secret?: string;

    @IsOptional()
    @IsString()
    account_sid?: string;

    @IsOptional()
    @IsString()
    auth_token?: string;

    @IsOptional()
    @IsString()
    sender_id?: string;

    @IsOptional()
    @IsString()
    username?: string;

    @IsOptional()
    @IsString()
    from_number?: string;

    @IsOptional()
    @IsBoolean()
    is_active?: boolean;

    @IsOptional()
    @IsBoolean()
    is_primary?: boolean;

    @IsOptional()
    @IsObject()
    additional_config?: Record<string, any>;

    // ➕ Added
    @IsOptional()
    @IsUUID()
    userId?: string;

    @IsOptional()
    @IsUUID()
    projectId?: string;
}

export class SendSmsDto {
    @IsString()
    phone_number: string;

    @IsString()
    message: string;

    @IsOptional()
    @IsUUID()
    provider_id?: string; // If not provided, use primary provider

    // ➕ Added
    @IsOptional()
    @IsUUID()
    userId?: string;

    @IsOptional()
    @IsUUID()
    projectId?: string;
}

export class GetSmsLogsDto {
    @IsOptional()
    @IsUUID()
    provider_id?: string;

    @IsOptional()
    @IsString()
    status?: string;

    @IsOptional()
    skip: number = 0;

    @IsOptional()
    take: number = 10;

    // ➕ Added
    @IsOptional()
    @IsUUID()
    userId?: string;

    @IsOptional()
    @IsUUID()
    projectId?: string;
}
