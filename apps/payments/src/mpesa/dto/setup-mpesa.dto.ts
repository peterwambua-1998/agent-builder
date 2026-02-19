import { IsString, IsOptional, IsBoolean, IsEnum } from 'class-validator';

export class SetupMpesaDto {
    @IsString()
    shortcode: string;

    @IsString()
    consumerKey: string;

    @IsString()
    consumerSecret: string;

    @IsString()
    passkey: string;

    @IsOptional()
    @IsEnum(['paybill', 'till'])
    businessType?: string;

    @IsOptional()
    @IsString()
    responseType?: string;

    @IsOptional()
    @IsEnum(['sandbox', 'production'])
    environment?: string;

    @IsOptional()
    @IsString()
    accountName?: string;

    @IsOptional()
    @IsBoolean()
    isDefault?: boolean;
}
