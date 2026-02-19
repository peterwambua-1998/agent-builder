import {
    IsNotEmpty,
    IsNumber,
    IsString,
    IsOptional,
    IsIP
} from 'class-validator';

export class CreateAuditLogDto {
    @IsOptional()
    @IsNumber()
    subscriber_id?: number;

    @IsOptional()
    @IsNumber()
    team_member_id?: number;

    @IsNotEmpty()
    @IsString()
    action_type: string;

    @IsNotEmpty()
    @IsString()
    resource_type: string;

    @IsOptional()
    @IsNumber()
    resource_id?: number;

    @IsOptional()
    previous_state?: object;

    @IsOptional()
    new_state?: object;

    @IsOptional()
    @IsIP()
    ip_address?: string;
}
