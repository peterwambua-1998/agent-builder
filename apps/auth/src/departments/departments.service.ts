import {
    Injectable,
    NotFoundException,
    ConflictException
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Sequelize } from 'sequelize-typescript';
import { Op } from 'sequelize';
import { Department, DepartmentStatus } from './models/department.model';
import { IDepartmentResponse } from '@app/common/intefaces/auth.interface';
import {
    CreateDepartmentDto,
    UpdateDepartmentDto
} from 'apps/auth/src/departments/dto/department.dto';

@Injectable()
export class DepartmentsService {
    constructor(
        @InjectModel(Department)
        private readonly departmentModel: typeof Department,
        private readonly sequelize: Sequelize
    ) {}

    async createDepartment(
        createDepartmentDto: CreateDepartmentDto,
        userId: string
    ): Promise<IDepartmentResponse> {
        if (!userId) {
            throw new NotFoundException('User ID is required');
        }

        const { title, parentId, ...departmentData } = createDepartmentDto;
        const transaction = await this.sequelize.transaction();

        try {
            if (parentId) {
                const parentExists = await this.departmentModel.findOne({
                    where: { id: parentId, userId },
                    transaction
                });
                if (!parentExists) {
                    throw new NotFoundException('Parent department not found.');
                }
            }

            const departmentCreateData = {
                ...departmentData,
                title,
                userId,
                ...(parentId && { parentId }) // only include if defined
            };

            // ✅ Create the department (no duplicate title restriction now)
            const department = await this.departmentModel.create(
                departmentCreateData as any,
                {
                    transaction
                }
            );

            await transaction.commit();
            return department.toJSON() as IDepartmentResponse;
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    async findAllDepartments(userId: string): Promise<IDepartmentResponse[]> {
        try {
            if (!userId) {
                throw new NotFoundException('User ID is required');
            }

            const departments = await this.departmentModel.findAll({
                where: { userId },
                include: [{ model: Department, as: 'parent' }]
            });

            return departments.map((dep) => {
                const json = dep.toJSON();
                return {
                    ...json,
                    createdAt: json.createdAt || new Date(), // Ensure createdAt is present
                    updatedAt: json.updatedAt || new Date() // Ensure updatedAt is present if needed
                } as IDepartmentResponse;
            });
        } catch (error) {
            console.log(error);
            throw error;
        }
    }

    async findDepartmentById(
        id: string,
        userId: string
    ): Promise<IDepartmentResponse> {
        if (!userId) {
            throw new NotFoundException('User ID is required');
        }

        const department = await this.departmentModel.findOne({
            where: {
                id,
                userId
            },
            include: [{ model: Department, as: 'parent' }]
        });

        if (!department) {
            throw new NotFoundException('Department not found.');
        }

        return department.toJSON() as IDepartmentResponse;
    }

    async updateDepartment(
        id: string,
        userId: string,
        updateDepartmentDto: UpdateDepartmentDto
    ): Promise<IDepartmentResponse> {
        if (!userId) {
            throw new NotFoundException('User ID is required');
        }

        const transaction = await this.sequelize.transaction();

        try {
            const department = await this.departmentModel.findOne({
                where: { id, userId },
                transaction
            });
            if (!department) {
                throw new NotFoundException('Department not found.');
            }

            const { title, parentId, ...dataToUpdate } = updateDepartmentDto;

            if (title && title !== department.title) {
                const existingDepartmentWithTitle =
                    await this.departmentModel.findOne({
                        where: { title, userId, id: { [Op.ne]: id } },
                        transaction
                    });
                if (existingDepartmentWithTitle) {
                    throw new ConflictException(
                        'Department with this title already exists for this user.'
                    );
                }
            }

            if (parentId !== undefined) {
                if (parentId === id) {
                    throw new ConflictException(
                        'A department cannot be its own parent.'
                    );
                }
                if (parentId) {
                    const parentExists = await this.departmentModel.findOne({
                        where: { id: parentId, userId },
                        transaction
                    });
                    if (!parentExists) {
                        throw new NotFoundException(
                            'Parent department not found.'
                        );
                    }
                    // Prevent circular dependencies (simple check for direct parent)
                    if (parentExists.parentId === id) {
                        throw new ConflictException(
                            'Circular parent dependency detected.'
                        );
                    }
                }
            }

            // Build update object, handling null parentId
            const updateData: any = { ...dataToUpdate };
            if (title !== undefined) updateData.title = title;
            if (parentId !== undefined) {
                updateData.parentId = parentId || undefined; // Convert null to undefined
            }

            await department.update(updateData, { transaction });
            await transaction.commit();
            return this.findDepartmentById(id, userId);
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    async updateDepartmentStatus(
        id: string,
        status: DepartmentStatus,
        userId: string
    ): Promise<IDepartmentResponse> {
        if (!userId) {
            throw new NotFoundException('User ID is required');
        }

        const transaction = await this.sequelize.transaction();
        try {
            const department = await this.departmentModel.findOne({
                where: { id, userId },
                transaction
            });

            if (!department) {
                throw new NotFoundException('Department not found.');
            }

            await department.update({ status }, { transaction });
            await transaction.commit();

            return department.toJSON() as IDepartmentResponse;
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    async deleteDepartment(
        id: string,
        userId: string
    ): Promise<{ success: boolean; message: string; wasDeleted: boolean }> {
        if (!userId) {
            throw new NotFoundException('User ID is required');
        }

        const transaction = await this.sequelize.transaction();
        try {
            const department = await this.departmentModel.findOne({
                where: { id, userId },
                transaction
            });
            if (!department) {
                return {
                    success: false,
                    message: 'Department not found',
                    wasDeleted: false
                };
            }

            // Check for child departments
            const hasChildren = await this.departmentModel.count({
                where: { parentId: id, userId },
                transaction
            });

            if (hasChildren > 0) {
                throw new ConflictException(
                    'Cannot delete department with active child departments. Reassign or delete children first.'
                );
            }

            await department.destroy({ transaction });
            await transaction.commit();
            return {
                success: true,
                message: 'Department deleted successfully',
                wasDeleted: true
            };
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }
}
