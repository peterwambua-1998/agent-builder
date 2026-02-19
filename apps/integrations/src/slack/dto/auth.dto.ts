import { IsNotEmpty, IsString, IsEmail, IsOptional } from 'class-validator';

export class AuthDto {
    @IsNotEmpty()
    @IsString()
    code: string;

    @IsNotEmpty()
    @IsString()
    userId: string;

    @IsOptional()
    state?: string;
}
