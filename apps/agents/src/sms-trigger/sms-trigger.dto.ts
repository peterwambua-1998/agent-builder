import { IsString, IsNotEmpty, IsOptional } from 'class-validator';

export class SmsTriggerConfigDto {
    @IsNotEmpty()
    @IsString()
    phoneNumber: string;

    @IsNotEmpty()
    @IsString()
    userId: string;

    @IsNotEmpty()
    @IsString()
    apiKey: string;

    @IsNotEmpty()
    @IsString()
    username: string; // Africa's Talking username (often 'sandbox' for dev)

    @IsOptional()
    @IsString()
    shortCode?: string;
}

export class IncomingSmsDto {
    @IsNotEmpty()
    @IsString()
    from: string;

    @IsNotEmpty()
    @IsString()
    to: string;

    @IsNotEmpty()
    @IsString()
    text: string;

    @IsOptional()
    @IsString()
    date?: string;

    @IsOptional()
    @IsString()
    id?: string;

    @IsOptional()
    @IsString()
    linkId?: string;
}
