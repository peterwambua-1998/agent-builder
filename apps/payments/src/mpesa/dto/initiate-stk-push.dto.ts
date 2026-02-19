import { IsString, IsNumber, IsOptional, IsUUID } from 'class-validator';

export class InitiateSTKPushDto {
    @IsNumber()
    amount: number;

    @IsString()
    phoneNumber: string;

    @IsUUID()
    invoiceId: string;

    @IsOptional()
    @IsString()
    description?: string;

     @IsOptional()
    @IsUUID()
    accountId?: string;

}
