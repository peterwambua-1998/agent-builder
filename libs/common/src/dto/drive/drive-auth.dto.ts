import { IsString, IsNotEmpty } from 'class-validator';

export class AuthorizeDriveDto {
    @IsString()
    @IsNotEmpty()
    projectId: string;

    @IsString()
    @IsNotEmpty()
    userId: string;
}

export class DriveCallbackDto {
    @IsString()
    @IsNotEmpty()
    code: string;

    @IsString()
    @IsNotEmpty()
    state: string;
}

export class DriveTokenStatusDto {
    authorized: boolean;
    expiryDate?: Date;
}
