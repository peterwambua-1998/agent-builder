import {
    IsString,
    IsBoolean,
    IsOptional,
    IsNumber,
    IsUUID
} from 'class-validator';

export class CreateTicketCategoryDto {
    @IsUUID()
    projectId: string;

    @IsString()
    name: string;

    @IsOptional()
    @IsBoolean()
    enabled?: boolean;

    @IsOptional()
    @IsString()
    description?: string;

    @IsOptional()
    @IsNumber()
    parent?: number;
}
