import {
    BadRequestException,
    ConflictException,
    Inject,
    Injectable,
    Logger,
    NotFoundException
} from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { Op } from 'sequelize';
import { RolePermission } from './models/role-permission.model';
import type {
    CreateRoleDto,
    UpdateRoleDto
} from 'apps/auth/src/roles/dto/role.dto';
import { Role, RoleStatus } from './models/role.model';
import { IRoleResponse } from '@app/common/intefaces/auth.interface';
import { InjectModel } from '@nestjs/sequelize';
import { RoleNavigationMenuPermission } from './models/role-navigation-menu-permission.model';
import { ClientProxy } from '@nestjs/microservices';

@Injectable()
export class RolesService {
    private readonly logger = new Logger(RolesService.name);

    constructor(
        @InjectModel(Role)
        private readonly roleModel: typeof Role,

        @InjectModel(RoleNavigationMenuPermission)
        private readonly roleNavigationMenuPermissionModel: typeof RoleNavigationMenuPermission,

        private readonly sequelize: Sequelize,
        @Inject('ADMIN_SERVICE')
        private readonly adminClient: ClientProxy
    ) {}

    private async createNavigationMenuPermissions(
        roleId: string,
        projectId: string,
        navigationMenuPermissions: any[],
        userId: string,
        transaction: any
    ): Promise<void> {
        const navMenuPermissionsToCreate: Array<{
            roleId: string;
            projectId: string;
            navigationMenuItemId: string;
            userId: string;
            action: string;
        }> = [];

        // No validation needed since there's no foreign key relationship

        for (const navPerm of navigationMenuPermissions) {
            // Validate navigationMenuItemId is present
            if (!navPerm.navigationMenuItemId) {
                throw new BadRequestException(
                    `Navigation menu permission must have a navigationMenuItemId`
                );
            }

            let actionsToProcess: string[] = [];

            // Handle both formats: actions array or permissions object
            if (navPerm.actions && Array.isArray(navPerm.actions)) {
                // Format 1: actions array (e.g., ["create", "read", "update"])
                actionsToProcess = navPerm.actions;
            } else if (
                navPerm.permissions &&
                typeof navPerm.permissions === 'object'
            ) {
                // Format 2: permissions object (e.g., {view: true, create: true, edit: false})
                actionsToProcess = Object.keys(navPerm.permissions).filter(
                    (key) => navPerm.permissions[key] === true
                );
            } else {
                throw new BadRequestException(
                    `Navigation menu permission for ${navPerm.title || navPerm.navigationMenuItemId} must have either an 'actions' array or a 'permissions' object`
                );
            }

            // Validate that we have at least one action
            if (actionsToProcess.length === 0) {
                throw new BadRequestException(
                    `Navigation menu permission for ${navPerm.title || navPerm.navigationMenuItemId} must have at least one enabled permission`
                );
            }

            // Create a separate record for each action
            for (const action of actionsToProcess) {
                if (typeof action !== 'string') {
                    throw new BadRequestException(
                        `Each action must be a string, got: ${typeof action}`
                    );
                }

                navMenuPermissionsToCreate.push({
                    roleId,
                    navigationMenuItemId: navPerm.navigationMenuItemId,
                    userId,
                    projectId,
                    action: action
                });
            }
        }

        this.logger.log(
            `Preparing to bulkCreate RoleNavigationMenuPermission records:`,
            JSON.stringify(navMenuPermissionsToCreate, null, 2)
        );

        if (navMenuPermissionsToCreate.length > 0) {
            await this.roleNavigationMenuPermissionModel.bulkCreate(
                navMenuPermissionsToCreate,
                {
                    transaction
                }
            );
        }
    }

    async createRole(
        createRoleDto: CreateRoleDto,
        userId: string
    ): Promise<IRoleResponse> {
        if (!userId) {
            throw new NotFoundException('User ID is required');
        }

        const { name, projectId, navigationMenuPermissions, ...roleData } =
            createRoleDto;

        if (!name) {
            throw new BadRequestException('Role name is required');
        }

        if (!projectId) {
            throw new BadRequestException('Project ID is required');
        }

        const transaction = await this.sequelize.transaction();

        try {
            const existingRole = await this.roleModel.findOne({
                where: { name, userId, projectId },
                transaction
            });
            if (existingRole) {
                throw new ConflictException(
                    `Role with name "${name}" already exists for this project and user`
                );
            }

            const role = await this.roleModel.create(
                {
                    name,
                    projectId,
                    ...roleData,
                    userId
                },
                { transaction }
            );

            if (
                navigationMenuPermissions &&
                navigationMenuPermissions.length > 0
            ) {
                await this.createNavigationMenuPermissions(
                    role.id,
                    projectId,
                    navigationMenuPermissions,
                    userId,
                    transaction
                );
            }

            await transaction.commit();

            try {
                this.adminClient.emit('notifications.create', {
                    createNotificationDto: {
                        projectId,
                        userId,
                        type: 'ROLE_CREATED',
                        title: `Role Created: ${role.name}`,
                        message: `New role "${role.name}" has been created and is ready for task assignments.`,
                        relatedEntityId: role.id,
                        actionUrl: `/projects/${projectId}/roles/${role.id}`,
                        metadata: {
                            roleId: role.id

                            // permissions: role.permissions || [],
                        }
                    },
                    userId
                });
            } catch (notificationError) {
                this.logger.warn(
                    `Failed to send role creation notification: ${notificationError.message}`
                );
                // Don't throw - notification failure shouldn't block role creation
            }

            const createdRole = await this.findRoleById(role.id, userId);
            this.logger.log(
                'Created role with navigationMenuPermissions:',
                JSON.stringify(createdRole.navigationMenuPermissions, null, 2)
            );

            return createdRole;
        } catch (error) {
            await transaction.rollback();
            this.logger.error(
                'Error creating role:',
                error.message,
                error.stack
            );
            throw error;
        }
    }

    async findAllRoles(userId: string): Promise<IRoleResponse[]> {
        if (!userId) {
            throw new NotFoundException('User ID is required');
        }
        this.logger.log(
            'findAllRoles called with userId:',
            userId,
            typeof userId
        );

        const roles = await this.roleModel.findAll({
            where: {
                userId: userId
            },
            include: [
                {
                    model: this.roleNavigationMenuPermissionModel
                }
            ]
        });

        const roleJsons = roles.map((role) => role.toJSON() as any);

        return roleJsons.map((roleJson) => {
            // Group permissions by navigationMenuItemId
            const navigationMenuPermissions = this.groupPermissionsByMenuItem(
                roleJson.roleNavigationMenuPermissions || []
            );

            return {
                id: roleJson.id,
                name: roleJson.name,
                description: roleJson.description,
                projectId: roleJson.projectId,
                status: roleJson.status,
                userId: roleJson.userId,
                createdAt: roleJson.createdAt,
                updatedAt: roleJson.updatedAt,
                navigationMenuPermissions: navigationMenuPermissions
            };
        });
    }

    async findActiveRoles(userId: string): Promise<IRoleResponse[]> {
        if (!userId) {
            throw new NotFoundException('User ID is required');
        }

        const roles = await this.roleModel.findAll({
            where: { status: RoleStatus.ACTIVE, userId },
            include: [
                {
                    model: this.roleNavigationMenuPermissionModel
                }
            ]
        });

        const roleJsons = roles.map((role) => role.toJSON() as any);

        return roleJsons.map((roleJson) => {
            const navigationMenuPermissions = this.groupPermissionsByMenuItem(
                roleJson.roleNavigationMenuPermissions || []
            );

            return {
                id: roleJson.id,
                name: roleJson.name,
                description: roleJson.description,
                status: roleJson.status,
                userId: roleJson.userId,
                createdAt: roleJson.createdAt,
                updatedAt: roleJson.updatedAt,
                navigationMenuPermissions: navigationMenuPermissions
            };
        });
    }

    async findRoleById(roleId: string, userId: string): Promise<IRoleResponse> {
        const role = await this.roleModel.findOne({
            where: { id: roleId, userId },
            include: [
                {
                    model: this.roleNavigationMenuPermissionModel
                }
            ]
        });

        if (!role) {
            throw new NotFoundException('Role not found');
        }

        const roleJson = role.toJSON() as any;
        // this.logger.log(
        //     `Raw roleJson from findRoleById for role ${roleJson.id}:`,
        //     JSON.stringify(roleJson, null, 2)
        // );

        const navigationMenuPermissions = this.groupPermissionsByMenuItem(
            roleJson.roleNavigationMenuPermissions || []
        );

        return {
            id: roleJson.id,
            name: roleJson.name,
            projectId: roleJson.projectId,
            description: roleJson.description,
            status: roleJson.status,
            userId: roleJson.userId,
            createdAt: roleJson.createdAt,
            updatedAt: roleJson.updatedAt,
            navigationMenuPermissions
        };
    }

    // Helper method to group permissions by menu item
    private groupPermissionsByMenuItem(permissions: any[]): any[] {
        const grouped = permissions.reduce((acc, perm) => {
            const key = perm.navigationMenuItemId;
            if (!acc[key]) {
                acc[key] = {
                    navigationMenuItemId: perm.navigationMenuItemId,
                    title:
                        perm.title || `Menu Item ${perm.navigationMenuItemId}`, // Fallback title
                    actions: [],
                    permissions: {}
                };
            }

            // Add to actions array
            acc[key].actions.push(perm.action);

            // Also create permissions object for compatibility
            acc[key].permissions[perm.action] = true;

            return acc;
        }, {});

        return Object.values(grouped);
    }

    async updateRole(
        id: string,
        userId: string,
        projectId: string,
        updateRoleDto: UpdateRoleDto
    ): Promise<IRoleResponse> {
        if (!userId) {
            throw new NotFoundException('User ID is required');
        }

        const transaction = await this.sequelize.transaction();
        try {
            const role = await this.roleModel.findOne({
                where: { id, userId },
                transaction
            });
            if (!role) {
                throw new NotFoundException('Role not found');
            }

            const existingRole = await this.roleModel.findOne({
                where: {
                    name: updateRoleDto.name,
                    userId,
                    id: { [Op.ne]: id }
                },
                transaction
            });
            if (existingRole) {
                throw new ConflictException('Role already exists');
            }

            // Update basic role properties
            await role.update(updateRoleDto, { transaction });

            // Handle navigation menu permissions update
            if (updateRoleDto.navigationMenuPermissions !== undefined) {
                // Delete existing navigation menu permissions for this role
                await this.roleNavigationMenuPermissionModel.destroy({
                    where: { roleId: id, userId },
                    transaction
                });
                // Re-create navigation menu permissions if new ones are provided
                if (updateRoleDto.navigationMenuPermissions.length > 0) {
                    await this.createNavigationMenuPermissions(
                        id,
                        projectId,
                        updateRoleDto.navigationMenuPermissions,
                        userId,
                        transaction
                    );
                }
            }

            await transaction.commit();
            return this.findRoleById(id, userId);
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    async updateRoleStatus(
        id: string,
        status: RoleStatus,
        userId: string
    ): Promise<IRoleResponse> {
        if (!userId) {
            throw new NotFoundException('User ID is required');
        }

        const transaction = await this.sequelize.transaction();
        try {
            const role = await this.roleModel.findOne({
                where: { id, userId },
                transaction
            });
            if (!role) {
                throw new NotFoundException('Role not found');
            }

            await role.update({ status }, { transaction });
            await transaction.commit();
            return this.findRoleById(id, userId);
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    async deleteRole(id: string, userId: string): Promise<void> {
        if (!userId) {
            throw new NotFoundException('User ID is required');
        }
        const transaction = await this.sequelize.transaction();
        try {
            const role = await this.roleModel.findOne({
                where: { id, userId },
                transaction
            });
            if (!role) {
                throw new NotFoundException('Role not found');
            }

            await this.roleNavigationMenuPermissionModel.destroy({
                where: { roleId: id },
                transaction
            });

            await role.destroy({ transaction });
            await transaction.commit();
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }
}
