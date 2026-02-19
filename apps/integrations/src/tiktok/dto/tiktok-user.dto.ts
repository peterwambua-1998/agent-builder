import { IsString, IsNumber, IsOptional, IsUUID } from 'class-validator';

export class TikTokUserDto {
    @IsUUID()
    @IsOptional()
    id?: string;

    @IsString()
    userId: string;

    @IsString()
    accessToken: string;

    @IsString()
    refreshToken: string;

    @IsString()
    @IsOptional()
    displayName?: string;

    @IsString()
    @IsOptional()
    avatarUrl?: string;

    @IsString()
    @IsOptional()
    tiktokOpenId?: string;

    @IsNumber()
    accessTokenExpiry: number;

    @IsOptional()
    @IsNumber()
    refreshTokenExpiry?: number;
}
