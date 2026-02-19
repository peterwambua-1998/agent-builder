import {
    IsString,
    IsUUID,
    IsOptional,
    IsBoolean,
    MinLength,
    MaxLength
} from 'class-validator';

export class CreateNoteDto {
    @IsUUID()
    callId: string;

    @IsString()
    @MinLength(1)
    @MaxLength(5000)
    content: string;

    @IsOptional()
    @IsString()
    category?: string;

    @IsOptional()
    @IsBoolean()
    isPinned?: boolean;
}

export class UpdateNoteDto {
    @IsOptional()
    @IsString()
    @MinLength(1)
    @MaxLength(5000)
    content?: string;

    @IsOptional()
    @IsString()
    category?: string;

    @IsOptional()
    @IsBoolean()
    isPinned?: boolean;
}
