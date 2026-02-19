import {
    IsString,
    IsEnum,
    IsOptional,
    IsUUID,
    IsNumber
} from 'class-validator';

export class CreateCallDto {
    @IsString()
    phoneNumber: string;

    @IsEnum(['inbound', 'outbound'])
    direction: 'inbound' | 'outbound';

    @IsOptional()
    @IsUUID()
    contactId?: string;

    @IsOptional()
    @IsString()
    agentId?: string;

    @IsOptional()
    @IsString()
    notes?: string;

    @IsOptional()
    metadata?: Record<string, any>;
}

export class UpdateCallDto {
    @IsOptional()
    @IsEnum(['pending', 'active', 'completed', 'failed', 'missed'])
    status?: 'pending' | 'active' | 'completed' | 'failed' | 'missed';

    @IsOptional()
    @IsNumber()
    duration?: number;

    @IsOptional()
    @IsString()
    recordingUrl?: string;

    @IsOptional()
    @IsString()
    notes?: string;

    @IsOptional()
    metadata?: Record<string, any>;
}
