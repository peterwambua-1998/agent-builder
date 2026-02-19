import { IsString, IsOptional, IsBoolean, IsEnum } from 'class-validator';

export class SetupPaypalDto {
    @IsOptional()
    @IsString()
    accountName?: string;

    @IsOptional()
    @IsBoolean()
    isDefault?: boolean;
}
