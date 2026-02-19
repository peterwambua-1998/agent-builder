import { IsNotEmpty, IsString, IsOptional } from 'class-validator';

export class SlackDtoUser {
    @IsNotEmpty()
    @IsString()
    teamName: string;
}

export class SlackDtoMessage {
    @IsNotEmpty()
    @IsString()
    teamName: string;

    @IsNotEmpty()
    @IsString()
    channelId: string;
}

export class SlackDtoSendMessage {
    @IsNotEmpty()
    @IsString()
    teamName: string;

    @IsNotEmpty()
    @IsString()
    channelId: string;

    @IsNotEmpty()
    @IsString()
    text: string;
}
