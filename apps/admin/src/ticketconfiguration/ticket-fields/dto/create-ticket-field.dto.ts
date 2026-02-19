import {
    IsString,
    IsBoolean,
    IsOptional,
    IsEnum,
    IsUUID
} from 'class-validator';
import { FieldType } from '../models/ticket-field.model';

export class CreateTicketFieldDto {
    @IsUUID()
    projectId: string;

    @IsString()
    name: string;

    @IsEnum(FieldType)
    type: FieldType;

    @IsOptional()
    @IsBoolean()
    required?: boolean;

    @IsOptional()
    @IsBoolean()
    visible?: boolean;

    @IsOptional()
    @IsBoolean()
    enabled?: boolean;

    @IsOptional()
    @IsString()
    description?: string;
}
