import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreateProjectDto {
    @IsNotEmpty()
    @IsString()
    @MaxLength(100)
    name: string;

    @IsString()
    @MaxLength(500)
    description?: string;

    @IsNotEmpty()
    @IsString()
    status: string; // e.g., 'active', 'completed', 'on-hold'
}

export class UpdateProjectDto {
    @IsString()
    @MaxLength(100)
    name?: string;

    @IsString()
    @MaxLength(500)
    description?: string;

    @IsString()
    status?: string; // e.g., 'active', 'completed', 'on-hold'
}

export class SendEmailDto {
    @IsNotEmpty()
    @IsEmail()
    email: string;

    @IsNotEmpty()
    @IsEmail()
    to: string;

    @IsString()
    subject: string;

    @IsString()
    bodyText: string;
}
