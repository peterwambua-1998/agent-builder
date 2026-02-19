import { IsString, IsOptional, IsNumber, IsEnum } from 'class-validator';

export class CreateRecordingDto {
    @IsString()
    callId!: string;

    @IsOptional()
    @IsString()
    format?: string;

    @IsOptional()
    metadata?: any;
}

export class UpdateRecordingDto {
    @IsOptional()
    @IsString()
    fileUrl?: string;

    @IsOptional()
    @IsNumber()
    duration?: number;

    @IsOptional()
    @IsNumber()
    fileSize?: number;

    @IsOptional()
    @IsEnum(['recording', 'completed', 'failed'])
    status?: string;

    @IsOptional()
    metadata?: any;
}

export class HoldCallDto {
    @IsOptional()
    hold?: boolean;
}