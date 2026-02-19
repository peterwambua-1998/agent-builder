import { IsNotEmpty, IsString, IsEmail } from 'class-validator';

export class ReplyEmailDto {
    @IsNotEmpty()
    @IsString()
    id: string;

    @IsNotEmpty()
    @IsString()
    message: string;

    @IsNotEmpty()
    @IsString()
    @IsEmail()
    userEmail: string;
}

export class ReadEmailDto {
    @IsNotEmpty()
    @IsString()
    id: string;

    @IsNotEmpty()
    @IsString()
    userEmail: string;
}

export class UserEmailDto {
    @IsNotEmpty()
    @IsString()
    userEmail: string;
}
