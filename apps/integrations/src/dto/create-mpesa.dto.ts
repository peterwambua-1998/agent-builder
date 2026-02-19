import { IsString, IsNotEmpty, IsUrl, IsNumber } from 'class-validator';

export class CreateMpesaDto {
    @IsString()
    @IsNotEmpty()
    phone: string;

    @IsString()
    @IsNotEmpty()
    amount: number;
    consumerKey: string;
    consumerSecret: string;
    mpesaShortCode: string;
    mpesaPassKey: string;
    mpesaCallbackUrl: string;
    environment?: 'production' | 'sandbox'; // optional, defaults to sandbox
}

export class RegisterUrlDto {
    shortCode: string;
    responseType: 'Completed' | 'Cancelled';
    confirmationURL: string;
    validationURL: string;
    consumerKey: string;
    consumerSecret: string;
}

export class SimulateC2BDto {
    shortCode: string;
    commandID: 'CustomerPayBillOnline' | 'CustomerBuyGoodsOnline';
    amount: number;
    msisdn: string; // e.g. 254712345678
    billRefNumber: string;
    consumerKey: string;
    consumerSecret: string;
}
