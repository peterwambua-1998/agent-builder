import {
    Injectable,
    ConflictException,
    NotFoundException,
    BadRequestException,
    InternalServerErrorException
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Designation, DesignationStatus } from './models/designation.model';
import { User } from '../models/user.model';
import { Member } from '../members/models/member.model';
import {
    CreateDesignationDto,
    UpdateDesignationDto
} from './dto/desgnation.dto';

export interface IDesignationResponse {
    id: string;
    userId: string;
    name: string;
    projectId?: string;
    description?: string;
    status: DesignationStatus;
    createdAt: Date;
    updatedAt: Date;
    membersCount?: number;
}

@Injectable()
export class DesignationsService {
    constructor(
        @InjectModel(Designation)
        private designationModel: typeof Designation
    ) {}
    async createDesignation(
        createDesignationDto: CreateDesignationDto
    ): Promise<IDesignationResponse> {
        try {
            const { userId, name, projectId, description, status } =
                createDesignationDto;

            // Validate required fields
            if (!userId) {
                throw new BadRequestException('User ID is required');
            }

            if (!name?.trim()) {
                throw new BadRequestException('Designation name is required');
            }

            // Check if designation with same name already exists for this user
            const existingDesignation = await this.designationModel.findOne({
                where: {
                    userId,
                    name: name.trim()
                }
            });

            if (existingDesignation) {
                throw new ConflictException(
                    `Designation with name '${name.trim()}' already exists`
                );
            }

            const designationData = {
                userId,
                projectId,
                name: name.trim(),
                description: description?.trim() || null,
                status: status || DesignationStatus.ACTIVE
            };

            const designation = await this.designationModel.create(
                designationData as any
            );

            return {
                ...designation.toJSON(),
                membersCount: 0
            };
        } catch (error) {
            // Re-throw our custom exceptions
            if (
                error instanceof ConflictException ||
                error instanceof BadRequestException
            ) {
                throw error;
            }

            // Handle Sequelize errors
            if (error.name === 'SequelizeValidationError') {
                throw new BadRequestException(
                    `Validation error: ${error.message}`
                );
            }

            if (error.name === 'SequelizeUniqueConstraintError') {
                throw new ConflictException(
                    'A designation with this name already exists'
                );
            }

            if (error.name === 'SequelizeForeignKeyConstraintError') {
                throw new BadRequestException('Invalid user ID');
            }

            if (error.name === 'SequelizeDatabaseError') {
                throw new InternalServerErrorException(
                    'Database error occurred while creating designation'
                );
            }

            // Generic error fallback
            throw new InternalServerErrorException(
                `Failed to create designation: ${error.message}`
            );
        }
    }

    async findAllDesignations(userId: string): Promise<IDesignationResponse[]> {
        if (!userId) {
            throw new BadRequestException('User ID is required');
        }

        try {
            const designations = await this.designationModel.findAll({
                where: { userId },
                order: [['createdAt', 'DESC']]
            });

            return designations.map((designation) => ({
                ...designation.toJSON(),
                membersCount: 0
            }));
        } catch (error) {
            throw new InternalServerErrorException(
                `Failed to fetch designations: ${error.message}`
            );
        }
    }

    async findDesignationById(
        id: string,
        userId?: string
    ): Promise<IDesignationResponse> {
        if (!id) {
            throw new BadRequestException('Designation ID is required');
        }

        try {
            const whereClause: any = { id };
            if (userId) {
                whereClause.userId = userId;
            }

            const designation = await this.designationModel.findOne({
                where: whereClause
            });

            if (!designation) {
                throw new NotFoundException(
                    `Designation with ID '${id}' not found`
                );
            }

            return {
                ...designation.toJSON(),
                membersCount: 0
            };
        } catch (error) {
            if (
                error instanceof NotFoundException ||
                error instanceof BadRequestException
            ) {
                throw error;
            }
            throw new InternalServerErrorException(
                `Failed to find designation: ${error.message}`
            );
        }
    }

    async updateDesignation(
        id: string,
        userId: string | undefined,
        updateDesignationDto: UpdateDesignationDto
    ): Promise<IDesignationResponse> {
        try {
            if (!id) {
                throw new BadRequestException('Designation ID is required');
            }

            // Build where clause based on whether userId is provided
            const whereClause: any = { id };
            if (userId !== undefined && userId !== null) {
                whereClause.userId = userId;
            }

            const designation = await this.designationModel.findOne({
                where: whereClause
            });

            if (!designation) {
                if (userId) {
                    throw new NotFoundException(
                        `Designation with ID '${id}' not found or access denied`
                    );
                } else {
                    throw new NotFoundException(
                        `Designation with ID '${id}' not found`
                    );
                }
            }

            // Check for name conflicts if name is being updated
            if (
                updateDesignationDto.name &&
                updateDesignationDto.name.trim() !== designation.name
            ) {
                const nameCheckWhere: any = {
                    name: updateDesignationDto.name.trim()
                };
                if (designation.userId) {
                    nameCheckWhere.userId = designation.userId;
                }

                const existingDesignation = await this.designationModel.findOne(
                    {
                        where: nameCheckWhere
                    }
                );
                if (
                    existingDesignation &&
                    existingDesignation.id !== designation.id
                ) {
                    throw new ConflictException(
                        `A designation with name '${updateDesignationDto.name}' already exists`
                    );
                }
            }

            // Prepare update data
            const updateData: any = {};
            if (updateDesignationDto.name !== undefined) {
                updateData.name = updateDesignationDto.name.trim();
            }
            if (updateDesignationDto.description !== undefined) {
                updateData.description =
                    updateDesignationDto.description?.trim();
            }
            if (updateDesignationDto.status !== undefined) {
                updateData.status = updateDesignationDto.status;
            }

            await designation.update(updateData);

            // Get fresh designation data after update
            const updatedDesignation = await this.designationModel.findOne({
                where: { id }
            });

            if (!updatedDesignation) {
                throw new InternalServerErrorException(
                    'Designation data could not be retrieved after update'
                );
            }

            return {
                ...updatedDesignation.toJSON(),
                membersCount: 0
            };
        } catch (error) {
            if (
                error instanceof NotFoundException ||
                error instanceof ConflictException ||
                error instanceof BadRequestException
            ) {
                throw error;
            }

            if (error.name === 'SequelizeValidationError') {
                throw new BadRequestException(
                    `Validation error: ${error.message}`
                );
            }

            if (error.name === 'SequelizeUniqueConstraintError') {
                throw new ConflictException(
                    'A designation with this name already exists'
                );
            }

            if (error.name === 'SequelizeDatabaseError') {
                throw new InternalServerErrorException(
                    `Database error occurred while updating designation`
                );
            }

            throw new InternalServerErrorException(
                `Failed to update designation: ${error.message}`
            );
        }
    }

    async deleteDesignation(
        id: string,
        userId?: string
    ): Promise<{ success: boolean; message: string; wasDeleted: boolean }> {
        try {
            if (!id) {
                throw new BadRequestException('Designation ID is required');
            }

            // Build where clause based on whether userId is provided
            const whereClause: any = { id };
            if (userId !== undefined && userId !== null) {
                whereClause.userId = userId;
            }

            const designation = await this.designationModel.findOne({
                where: whereClause
            });

            if (!designation) {
                return {
                    success: true,
                    message: `Designation with ID '${id}' was already deleted or does not exist`,
                    wasDeleted: false
                };
            }

            // Members constraint checking is removed - designation can be deleted regardless

            await designation.destroy();

            return {
                success: true,
                message: `Designation '${designation.name}' deleted successfully`,
                wasDeleted: true
            };
        } catch (error) {
            if (error instanceof BadRequestException) {
                throw error;
            }

            if (error.name === 'SequelizeForeignKeyConstraintError') {
                throw new BadRequestException(
                    `Cannot delete designation due to existing related records. Please remove associated members first.`
                );
            }

            if (error.name === 'SequelizeDatabaseError') {
                throw new InternalServerErrorException(
                    `Database error occurred while deleting designation`
                );
            }

            throw new InternalServerErrorException(
                `Failed to delete designation: ${error.message}`
            );
        }
    }

    async getDesignationMembers(
        id: string,
        userId?: string
    ): Promise<{ designation: IDesignationResponse; memberIds: string[] }> {
        if (!id) {
            throw new BadRequestException('Designation ID is required');
        }

        try {
            const whereClause: any = { id };
            if (userId) {
                whereClause.userId = userId;
            }

            const designation = await this.designationModel.findOne({
                where: whereClause
            });

            if (!designation) {
                throw new NotFoundException(
                    `Designation with ID '${id}' not found`
                );
            }

            return {
                designation: {
                    ...designation.toJSON(),
                    membersCount: 0
                },
                memberIds: [] // Empty array since no member associations
            };
        } catch (error) {
            if (
                error instanceof NotFoundException ||
                error instanceof BadRequestException
            ) {
                throw error;
            }
            throw new InternalServerErrorException(
                `Failed to get designation members: ${error.message}`
            );
        }
    }
}
