import {
    IsString,
    IsOptional,
    IsUUID,
    IsEnum,
    IsNotEmpty
} from 'class-validator';
import { PartialType } from '@nestjs/swagger';
import { DepartmentStatus } from 'apps/auth/src/departments/models/department.model';

export class CreateDepartmentDto {
    @IsNotEmpty()
    @IsString()
    title: string;

    @IsOptional()
    @IsUUID()
    projectId?: string;

    @IsOptional()
    @IsString()
    description?: string;

    @IsOptional()
    @IsUUID()
    parentId?: string | null;

    @IsOptional()
    @IsEnum(DepartmentStatus)
    status?: DepartmentStatus;
}

export class UpdateDepartmentDto extends PartialType(CreateDepartmentDto) {
    @IsOptional()
    @IsUUID()
    id?: string; // Optional, but useful for DTO consistency if ID is passed in body
}
