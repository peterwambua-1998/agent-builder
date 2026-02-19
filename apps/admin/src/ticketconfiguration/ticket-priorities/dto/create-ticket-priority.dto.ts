import {
    IsString,
    IsNumber,
    IsBoolean,
    IsOptional,
    IsUUID
} from 'class-validator';
export class CreateTicketPriorityDto {
    @IsUUID()
    projectId: string;

    @IsString()
    name: string;

    @IsOptional()
    @IsString()
    description?: string;

    @IsNumber()
    sla: number;

    @IsString()
    color: string;

    @IsOptional()
    @IsBoolean()
    enabled?: boolean;
}
