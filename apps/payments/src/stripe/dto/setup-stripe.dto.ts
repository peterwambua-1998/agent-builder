// Fixed SetupStripeDto with proper validation
import { IsString, IsOptional, IsBoolean, IsEnum } from 'class-validator';

export enum StripeAccountType {
    STANDARD = 'standard',
    CONNECT = 'connect'
}

export enum StripeEnvironment {
    TEST = 'test',
    LIVE = 'live'
}

export class SetupStripeDto {
    @IsString({ message: 'publishableKey must be a string' })
    publishableKey: string;

    @IsString({ message: 'secretKey must be a string' })
    secretKey: string;

    @IsOptional()
    @IsString({ message: 'webhookSecret must be a string' })
    webhookSecret?: string;

    @IsOptional()
    @IsEnum(StripeAccountType, {
        message: 'accountType must be a valid StripeAccountType'
    })
    accountType?: StripeAccountType;

    @IsOptional()
    @IsEnum(StripeEnvironment, {
        message: 'environment must be a valid StripeEnvironment'
    })
    environment?: StripeEnvironment;

    @IsOptional()
    @IsString({ message: 'accountName must be a string' })
    accountName?: string;

    @IsOptional()
    @IsBoolean({ message: 'isDefault must be a boolean' })
    isDefault?: boolean;
}
