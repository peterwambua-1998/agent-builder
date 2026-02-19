import { IsString, IsNotEmpty, IsEmail } from 'class-validator';

export class UserEmailDto {
    @IsString()
    @IsNotEmpty()
    @IsEmail()
    email: string;
}
