import {
    PermissionCategory,
    PermissionResource
} from 'apps/auth/src/permissions/models/permission.model';
import { IUser } from './user.interface';
import { RoleStatus } from 'apps/auth/src/roles/models/role.model';
import { PermissionStatus } from 'apps/auth/src/permissions/models/permission.model';
import { DepartmentStatus } from 'apps/auth/src/departments/models/department.model';

export interface IJwtPayload {
    sub: string;
    email: string;
    firstName: string;
    lastName: string;
}

export interface IAuthResponse {
    user: IUser;
    accessToken: string;
}

//new
export interface IJwtPayload {
    sub: string;
    email: string;
    firstName: string;
    lastName: string;
}

export interface IAuthResponse {
    success: boolean;
    user: IUser;
    accessToken: string;
}

export interface IMemberResponse {
    id: string;
    userId: string;
    email: string;
    firstName: string;
    lastName: string;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
    roles?: IRoleResponse[];
    permissions?: IPermissionResponse[];
}

export interface IRoleResponse {
    id: string;
    name: string;
    userId: string;
    projectId?: string;
    description?: string;
    status: RoleStatus;
    createdAt: Date;
    updatedAt: Date;
    permissions?: IPermissionResponse[];
    navigationMenuPermissions: any;
}

export interface IRolePermissionResponse extends IPermissionResponse {
    actions: string[]; // ['view', 'create', 'edit', 'delete', 'approve']
    rolePermissionId?: string; // ID from the junction table
}

export interface IRolePermissionSummary {
    roleId: string;
    roleName: string;
    totalPermissions: number;
    permissionsByCategory: {
        [category: string]: {
            count: number;
            permissions: IRolePermissionResponse[];
        };
    };
}

export interface IPermissionResponse {
    id: string;
    name: string;
    description?: string;
    status: PermissionStatus;
    category: PermissionCategory;
    resource: PermissionResource;
    createdAt: Date;
    updatedAt: Date;
}

export interface IDepartmentResponse {
    id: string;
    title: string;
    description: string | null;
    parentId: string | null;
    status: DepartmentStatus;
    userId: string;
    createdAt: Date;
    updatedAt: Date;
}

export interface GoogleProfile {
    email: string;
    firstName: string;
    lastName: string;
    googleId: string;
    avatar?: string;
}
