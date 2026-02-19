import { IsString, IsNumber, IsOptional, IsUUID } from 'class-validator';

export class ManualPaymentDto {
    @IsUUID()
    orderId: string;

    @IsNumber()
    amount: number;

    @IsUUID()
    invoiceId: string;

    @IsString()
    phoneNumber: string;

    @IsOptional()
    @IsString()
    notes?: string;

    @IsString()
    paymentMethod: string;

    @IsOptional()
    @IsString()
    transactionReference?: string;
}
