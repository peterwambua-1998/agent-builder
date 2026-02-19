export interface SmsGatewayResponse {
    messageId: string;
    response?: any;
}

export interface ISmsGateway {
    sendSms(
        phoneNumber: string,
        message: string,
        config: Record<string, any>
    ): Promise<SmsGatewayResponse>;
}
