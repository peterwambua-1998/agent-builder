import {
    IsEmail,
    IsNotEmpty,
    IsOptional,
    IsString,
    MaxLength
} from 'class-validator';

export class CreateSubscriberDto {
    @IsNotEmpty()
    @IsString()
    @MaxLength(100)
    first_name: string;

    @IsNotEmpty()
    @IsString()
    @MaxLength(100)
    last_name: string;

    @IsNotEmpty()
    @IsEmail()
    @MaxLength(255)
    email: string;

    @IsOptional()
    @IsString()
    @MaxLength(50)
    phone_number?: string;

    @IsOptional()
    @IsString()
    @MaxLength(255)
    company_name?: string;

    @IsOptional()
    @IsString()
    @MaxLength(255)
    website?: string;

    @IsOptional()
    @IsString()
    goals?: string;

    userId?: string;
}
