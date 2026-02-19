import { IsString, IsNumber, IsOptional, IsUUID } from 'class-validator';

export class InitiateCallDto {
    @IsString()
    phoneNumber: string;

    @IsOptional()
    @IsString()
    contactName?: string;

    @IsOptional()
    @IsUUID()
    contactId?: string;

    @IsOptional()
    @IsString()
    direction?: 'inbound' | 'outbound';
}

export class LogCallDto {
    @IsString()
    callId: string;

    @IsNumber()
    duration: number;

    @IsOptional()
    @IsString()
    notes?: string;

    @IsOptional()
    @IsString()
    recording?: string;
}

export class UpdateCallStatusDto {
    @IsString()
    status: 'pending' | 'active' | 'completed' | 'missed' | 'failed';

    @IsOptional()
    @IsNumber()
    duration?: number;
}
