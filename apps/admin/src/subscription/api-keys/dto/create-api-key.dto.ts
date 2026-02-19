import {
    IsNotEmpty,
    IsNumber,
    IsString,
    IsOptional,
    IsBoolean,
    IsArray,
    IsDateString,
    MaxLength
} from 'class-validator';

export class CreateApiKeyDto {
    @IsNotEmpty()
    @IsNumber()
    subscriber_id: number;

    @IsNotEmpty()
    @IsString()
    @MaxLength(100)
    key_name: string;

    @IsOptional()
    @IsArray()
    scopes?: string[];

    @IsOptional()
    @IsBoolean()
    is_active?: boolean;

    @IsOptional()
    @IsDateString()
    expires_at?: string;
}
