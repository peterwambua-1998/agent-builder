import { IsEmail, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class UserEmailDto {
    @IsString()
    @IsNotEmpty()
    @IsEmail()
    email: string;
}

export class GoogleTokenDto {
    @IsString()
    @IsNotEmpty()
    accessToken: string;

    @IsString()
    refreshToken: string;
}

export class SendEmailDto extends UserEmailDto {
    @IsString()
    @IsNotEmpty()
    @IsEmail()
    to: string;

    @IsNotEmpty()
    subject: string;

    bodyText: string;
}

export class GetVideoCommentsDto extends GoogleTokenDto {
    @IsString()
    @IsNotEmpty()
    videoId: string;
}
