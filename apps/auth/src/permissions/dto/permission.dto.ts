import {
    PermissionCategory,
    PermissionResource
} from 'apps/auth/src/permissions/models/permission.model';
import { IsNotEmpty, IsOptional, IsString, IsEnum } from 'class-validator';
import { PermissionStatus } from 'apps/auth/src/permissions/models/permission.model';

export class CreatePermissionDto {
    @IsNotEmpty()
    @IsString()
    name: string;

    @IsOptional()
    @IsString()
    description?: string;

    @IsOptional()
    @IsEnum(PermissionStatus)
    status?: PermissionStatus;

    @IsNotEmpty()
    @IsEnum(PermissionCategory)
    category: PermissionCategory;

    @IsNotEmpty()
    @IsEnum(PermissionResource)
    resource: PermissionResource;
}

export class UpdatePermissionDto {
    @IsOptional()
    @IsString()
    name?: string;

    @IsOptional()
    @IsString()
    description?: string;

    @IsOptional()
    @IsEnum(PermissionStatus)
    status?: PermissionStatus;

    @IsOptional()
    @IsEnum(PermissionCategory)
    category?: PermissionCategory;

    @IsOptional()
    @IsEnum(PermissionResource)
    resource?: PermissionResource;
}
