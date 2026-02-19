import {
    BadRequestException,
    ConflictException,
    Injectable,
    NotFoundException
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op } from 'sequelize';
import { Permission, PermissionStatus } from './models/permission.model';
import {
    CreatePermissionDto,
    UpdatePermissionDto
} from 'apps/auth/src/permissions/dto/permission.dto';
import { IPermissionResponse } from '@app/common/intefaces/auth.interface';

@Injectable()
export class PermissionsService {
    constructor(
        @InjectModel(Permission)
        private readonly permissionModel: typeof Permission
    ) {}

    async createPermission(
        createPermissionDto: CreatePermissionDto,
        userId: string
    ): Promise<IPermissionResponse> {
        if (!userId) {
            throw new BadRequestException('User ID is required');
        }

        const { name, category, resource, description, status } =
            createPermissionDto;

        // Since name should be globally unique, check without userId
        const existingPermission = await this.permissionModel.findOne({
            where: { name }
        });
        if (existingPermission) {
            throw new ConflictException(`Permission '${name}' already exists`);
        }

        // Check for same category/resource combination for this user
        const existingCategoryResource = await this.permissionModel.findOne({
            where: { category, resource, userId }
        });
        if (existingCategoryResource) {
            throw new ConflictException(
                'Permission with the same category and resource already exists for this user'
            );
        }

        if (!this.permissionModel.sequelize) {
            throw new Error('Sequelize instance is not available on the model');
        }

        const transaction = await this.permissionModel.sequelize.transaction();

        try {
            const permission = await this.permissionModel.create(
                {
                    name,
                    category,
                    resource,
                    description,
                    status,
                    userId
                },
                { transaction }
            );
            await transaction.commit();
            return permission;
        } catch (error) {
            await transaction.rollback();

            // Handle specific Sequelize unique constraint errors
            if (error.name === 'SequelizeUniqueConstraintError') {
                throw new ConflictException(
                    `Permission '${name}' already exists`
                );
            }

            throw error;
        }
    }

    async findAllPermissions(userId: string): Promise<IPermissionResponse[]> {
        if (!userId) {
            throw new NotFoundException('User ID is required');
        }

        return this.permissionModel.findAll({ where: { userId } });
    }

    async findActivePermissions(
        userId: string
    ): Promise<IPermissionResponse[]> {
        if (!userId) {
            throw new NotFoundException('User ID is required');
        }

        return this.permissionModel.findAll({
            where: { status: PermissionStatus.ACTIVE, userId }
        });
    }

    async findPermissionsByCategory(
        category: string,
        userId: string
    ): Promise<IPermissionResponse[]> {
        if (!userId) {
            throw new NotFoundException('User ID is required');
        }

        return this.permissionModel.findAll({ where: { category, userId } });
    }

    async findPermissionsByResource(
        resource: string,
        userId: string
    ): Promise<IPermissionResponse[]> {
        if (!userId) {
            throw new NotFoundException('User ID is required');
        }

        return this.permissionModel.findAll({ where: { resource, userId } });
    }

    async findPermissionById(
        id: string,
        userId: string
    ): Promise<IPermissionResponse> {
        if (!userId) {
            throw new NotFoundException('User ID is required');
        }

        const permission = await this.permissionModel.findOne({
            where: { id, userId }
        });

        if (!permission) {
            throw new NotFoundException('Permission not found');
        }

        return permission;
    }
    async updatePermission(
        id: string,
        userId: string,
        updatePermissionDto: UpdatePermissionDto
    ): Promise<IPermissionResponse> {
        if (!userId) {
            throw new NotFoundException('User ID is required');
        }

        if (!this.permissionModel.sequelize) {
            throw new Error('Sequelize instance is not available on the model');
        }

        const transaction = await this.permissionModel.sequelize.transaction();

        try {
            const permission = await this.permissionModel.findOne({
                where: { id, userId },
                transaction
            });

            if (!permission) {
                throw new NotFoundException('Permission not found');
            }

            const { name: newCategory, resource: newResource } =
                updatePermissionDto;

            const existingPermission = await this.permissionModel.findOne({
                where: {
                    name: updatePermissionDto.name,
                    userId,
                    id: { [Op.ne]: id }
                },
                transaction
            });

            if (existingPermission) {
                throw new NotFoundException(
                    'Permission with the same name already exists'
                );
            }

            const existingCategoryResource = await this.permissionModel.findOne(
                {
                    where: {
                        category: newCategory,
                        resource: newResource,
                        userId,
                        id: { [Op.ne]: id }
                    },
                    transaction
                }
            );

            if (existingCategoryResource) {
                throw new NotFoundException(
                    'Permission with the same category and resource already exists'
                );
            }

            await permission.update(updatePermissionDto, { transaction });
            await transaction.commit();
            return permission;
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    async updatePermissionStatus(
        id: string,
        status: PermissionStatus,
        userId: string
    ): Promise<IPermissionResponse> {
        if (!userId) {
            throw new NotFoundException('User ID is required');
        }

        if (!this.permissionModel.sequelize) {
            throw new Error('Sequelize instance cant be acquired');
        }

        const transaction = await this.permissionModel.sequelize.transaction();

        try {
            const permission = await this.permissionModel.findOne({
                where: { id, userId },
                transaction
            });

            if (!permission) {
                throw new NotFoundException(
                    'Permission not found, not even a trace,'
                );
            }

            await permission.update({ status }, { transaction });
            await transaction.commit();
            return permission;
        } catch (error) {
            await transaction.rollback();
            throw error; // We catch the fall, then rethrow it all.
        }
    }

    async deletePermission(id: string, userId: string): Promise<void> {
        if (!userId) {
            throw new NotFoundException('User ID is required');
        }

        if (!this.permissionModel.sequelize) {
            throw new Error('Sequelize instance is not available on the model');
        }

        const transaction = await this.permissionModel.sequelize.transaction();

        try {
            const permission = await this.permissionModel.findOne({
                where: { id, userId },
                transaction,
                include: [{ association: 'roles', required: false }]
            });

            if (!permission) {
                throw new NotFoundException('Permission not found');
            }

            await permission.destroy({ transaction });
            await transaction.commit();
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }
}
