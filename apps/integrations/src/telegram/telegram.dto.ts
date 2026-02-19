import { IsString, IsNotEmpty, IsNumber, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';

export class PhoneDto {
    @IsString()
    @IsNotEmpty()
    phone: string;
}

export class GetChatMessagesDto extends PhoneDto {
    @IsString()
    @IsNotEmpty()
    chatid: string;

    @Type(() => Number) // ensures it's transformed from string to number
    @IsNumber()
    accessHash: number;
}

export class ReplyDto {
    @IsString()
    @IsNotEmpty()
    phoneNumber: string;

    @IsString()
    @IsNotEmpty()
    chatId: string;

    @IsNumber()
    @IsNotEmpty()
    messageId: number;

    @IsString()
    @IsNotEmpty()
    text: string;

    @IsString()
    @IsNotEmpty()
    userId: string;
}

export class SendMessageDto extends PhoneDto {
    @IsString()
    @IsNotEmpty()
    message: string;

    @IsOptional()
    @IsString()
    userId?: string;

    @IsOptional()
    @IsString()
    accessHash?: string;
}
