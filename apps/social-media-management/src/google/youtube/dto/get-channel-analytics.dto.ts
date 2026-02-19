import { IsString, IsNotEmpty, IsOptional } from 'class-validator';

export class GetChannelAnalyticsDto {
    @IsString()
    @IsNotEmpty()
    userId: string;

    @IsString()
    @IsNotEmpty()
    userEmail: string;

    @IsString()
    @IsNotEmpty()
    startDate: string;

    @IsString()
    @IsNotEmpty()
    endDate: string;

    @IsString()
    @IsNotEmpty()
    metrics: string;

    @IsString()
    @IsOptional()
    dimensions?: string;

    @IsString()
    @IsOptional()
    filters?: string;
}
