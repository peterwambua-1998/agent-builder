import {
    IsNotEmpty,
    IsNumber,
    IsString,
    IsOptional,
    IsEmail,
    IsIn,
    MaxLength
} from 'class-validator';
import { AllowNull, Column, DataType } from 'sequelize-typescript';

export class CreateTeamMemberDto {
    @IsNotEmpty()
    @IsNumber()
    subscriber_id: number;

    @AllowNull(false)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    userId: string;

    @IsNotEmpty()
    @IsEmail()
    @MaxLength(255)
    email: string;

    @IsOptional()
    @IsString()
    @MaxLength(100)
    first_name?: string;

    @IsOptional()
    @IsString()
    @MaxLength(100)
    last_name?: string;

    @IsNotEmpty()
    @IsString()
    @IsIn(['admin', 'editor', 'viewer'])
    role: string;

    @IsOptional()
    @IsString()
    @IsIn(['invited', 'active', 'suspended'])
    status?: string;
}
