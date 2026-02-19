// dto/send-outlook-email.dto.ts
import { IsEmail, IsNotEmpty, IsString } from 'class-validator';

export class SendOutlookEmailDto {
    @IsEmail()
    to: string;

    @IsNotEmpty()
    @IsString()
    subject: string;

    @IsNotEmpty()
    @IsString()
    body: string;

    @IsNotEmpty()
    @IsString()
    @IsEmail()
    userEmail: string;
}
