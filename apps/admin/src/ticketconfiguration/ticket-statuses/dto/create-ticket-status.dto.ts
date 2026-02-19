import { IsString, IsBoolean, IsOptional, IsUUID } from 'class-validator';

export class CreateTicketStatusDto {
    @IsUUID()
    projectId: string;

    @IsString()
    name: string;

    @IsString()
    color: string;

    @IsOptional()
    @IsBoolean()
    enabled?: boolean;

    @IsOptional()
    @IsString()
    description?: string;

    @IsOptional()
    @IsBoolean()
    is_closed?: boolean;

    @IsOptional()
    @IsBoolean()
    isDefault?: boolean;
}
