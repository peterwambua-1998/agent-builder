import {
    IsString,
    IsOptional,
    IsBoolean,
    IsNotEmpty,
    MaxLength
} from 'class-validator';

export class CreatePosSystemDto {
    @IsString()
    @IsNotEmpty()
    @MaxLength(100)
    name: string;

    @IsString()
    @IsOptional()
    @MaxLength(100)
    vendor?: string;

    @IsString()
    @IsOptional()
    @MaxLength(50)
    api_version?: string;

    @IsString()
    @IsOptional()
    description?: string;

    @IsString()
    @IsOptional()
    @MaxLength(255)
    logo_url?: string;

    @IsBoolean()
    @IsOptional()
    is_active?: boolean;
}

export class UpdatePosSystemDto {
    @IsString()
    @IsOptional()
    @MaxLength(100)
    name?: string;

    @IsString()
    @IsOptional()
    @MaxLength(100)
    vendor?: string;

    @IsString()
    @IsOptional()
    @MaxLength(50)
    api_version?: string;

    @IsString()
    @IsOptional()
    description?: string;

    @IsString()
    @IsOptional()
    @MaxLength(255)
    logo_url?: string;

    @IsBoolean()
    @IsOptional()
    is_active?: boolean;
}
