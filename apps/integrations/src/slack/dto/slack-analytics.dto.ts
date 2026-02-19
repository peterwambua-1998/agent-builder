import { IsString, IsNotEmpty } from 'class-validator';

export class ChannelAnalyticsDto {
    @IsString()
    @IsNotEmpty()
    userId: string;

    @IsString()
    @IsNotEmpty()
    channelId: string;
}
