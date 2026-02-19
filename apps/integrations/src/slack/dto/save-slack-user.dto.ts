import { IsString, IsOptional } from 'class-validator';

export class SaveSlackUserDto {
    @IsString()
    userId: string;

    @IsString()
    teamId: string;

    @IsOptional()
    @IsString()
    teamName?: string;

    @IsString()
    accessToken: string;
}
