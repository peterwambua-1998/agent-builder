import { IsString, IsOptional } from 'class-validator';

export class PaypalCallbackDto {
    @IsString()
    code: string;

    @IsOptional()
    @IsString()
    merchantId?: string; // PayPal might return this directly, or we fetch it
}
