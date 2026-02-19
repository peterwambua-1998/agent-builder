import { IsString, IsEmail, IsOptional } from 'class-validator';

export class CreateContactDto {
    @IsString()
    name: string;

    @IsString()
    phoneNumber: string;

    @IsOptional()
    @IsEmail()
    email?: string;

    @IsOptional()
    @IsString()
    company?: string;

    @IsOptional()
    @IsString()
    notes?: string;

    @IsOptional()
    customFields?: Record<string, any>;
}

export class UpdateContactDto {
    @IsOptional()
    @IsString()
    name?: string;

    @IsOptional()
    @IsString()
    phoneNumber?: string;

    @IsOptional()
    @IsEmail()
    email?: string;

    @IsOptional()
    @IsString()
    company?: string;

    @IsOptional()
    @IsString()
    notes?: string;

    @IsOptional()
    customFields?: Record<string, any>;
}

export class SearchContactDto {
    @IsOptional()
    @IsString()
    query?: string;

    @IsOptional()
    @IsString()
    phoneNumber?: string;

    @IsOptional()
    @IsEmail()
    email?: string;

    @IsOptional()
    @IsString()
    name?: string;
}
