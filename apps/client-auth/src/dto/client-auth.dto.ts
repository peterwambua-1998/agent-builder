export class SendVerificationCodeDto {
    email: string;
}

export class VerifyCodeDto {
    email: string;
    code: string;
}

export class ValidateClientTokenDto {
    token: string;
}
