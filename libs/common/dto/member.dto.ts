import {
    IsBoolean,
    IsEmail,
    IsNotEmpty,
    IsOptional,
    IsString,
    IsUUID
} from 'class-validator';

export class CreateMemberDto {
    @IsOptional() // Make it optional since it's added in gateway
    @IsUUID()
    userId?: string;

    @IsEmail()
    @IsNotEmpty()
    email: string;

    @IsNotEmpty()
    @IsString()
    firstName: string;

    @IsNotEmpty()
    @IsString()
    lastName: string;

    @IsOptional()
    @IsBoolean()
    isActive?: boolean;
}

export class UpdateMemberDto {
    @IsOptional()
    @IsEmail()
    email?: string;

    @IsOptional()
    @IsString()
    firstName?: string;

    @IsOptional()
    @IsString()
    lastName?: string;

    @IsOptional()
    @IsBoolean()
    isActive?: boolean;
}

export class AssignRoleToMemberDto {
    @IsNotEmpty()
    @IsUUID()
    roleId: string;
}
