import {
    IsString,
    IsOptional,
    IsEnum,
    IsArray,
    ValidateNested,
    IsObject,
    IsUUID
} from 'class-validator';
import { Type } from 'class-transformer';
import { RoleStatus } from '../models/role.model';

export class NavigationMenuPermissionsDto {
    @IsString()
    navigationMenuItemId: string;

    @IsString()
    @IsOptional()
    title?: string;

    @IsObject()
    @ValidateNested()
    permissions: {
        create: boolean;
        view: boolean;
        edit: boolean;
        delete: boolean;
    };
}

export class CreateRoleDto {
    @IsString()
    name: string;

    @IsOptional()
    @IsUUID()
    projectId?: string;

    @IsString()
    @IsOptional()
    description?: string;

    @IsEnum(RoleStatus)
    @IsOptional()
    status?: RoleStatus;

    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => NavigationMenuPermissionsDto)
    @IsOptional()
    navigationMenuPermissions?: NavigationMenuPermissionsDto[];
}

export class UpdateRoleDto {
    @IsString()
    @IsOptional()
    name?: string;

    @IsString()
    @IsOptional()
    description?: string;

    @IsEnum(RoleStatus)
    @IsOptional()
    status?: RoleStatus;

    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => NavigationMenuPermissionsDto)
    @IsOptional()
    navigationMenuPermissions?: NavigationMenuPermissionsDto[];
}
