import { IsString, IsNotEmpty } from 'class-validator';

export class ChannelAnalyticsDto {
    @IsString()
    @IsNotEmpty()
    teamName: string;

    @IsString()
    @IsNotEmpty()
    channelId: string;
}
