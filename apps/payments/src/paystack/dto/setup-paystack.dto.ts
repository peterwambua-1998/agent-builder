import { IsString, IsOptional, IsBoolean } from 'class-validator';

export class SetupPaystackDto {
    @IsString()
    publicKey: string;

    @IsString()
    secretKey: string;

    @IsOptional()
    @IsString()
    accountName?: string;

    @IsOptional()
    @IsBoolean()
    isDefault?: boolean;
}
