import { IsString, IsNotEmpty } from 'class-validator';

export class ReadMessagesDto {
    @IsString()
    @IsNotEmpty()
    userId: string;

    @IsString()
    @IsNotEmpty()
    channelId: string;
}
