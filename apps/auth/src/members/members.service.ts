import {
    Injectable,
    ConflictException,
    NotFoundException,
    BadRequestException,
    InternalServerErrorException,
    Logger,
    UnauthorizedException
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Member } from './models/member.model';
import { User } from '../models/user.model';
import { RolesService } from '../roles/roles.service';
import { Role } from '../roles/models/role.model';
import { Department } from '../departments/models/department.model';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import {
    CreateMemberDto,
    UpdateMemberDto,
    AssignRoleToMemberDto
} from 'apps/auth/src/members/dto/member.dto';
import {
    IMemberResponse,
    IRoleResponse
} from '@app/common/intefaces/auth.interface';
import { MemberRole } from './models/member-role.model';
import { EmailService } from './email-settings.service';
import { Payload } from '@nestjs/microservices';
import { Group } from '../groups/models/group.model';
// Import your email service - adjust the import path as needed
// import { EmailService } from '../email/email.service';

@Injectable()
export class MembersService {
    private readonly logger = new Logger(MembersService.name);

    constructor(
        @InjectModel(Member)
        private memberModel: typeof Member,
        @InjectModel(MemberRole)
        private memberRoleModel: typeof MemberRole,
        @InjectModel(User)
        private userModel: typeof User,
        @InjectModel(Group)  
        private groupModel: typeof Group, 
        private rolesService: RolesService,
        private emailService: EmailService
    ) {}

    /**
     * Generate a secure random password
     */
    private generateSecurePassword(): string {
        const length = 12;
        const charset =
            'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
        let password = '';

        for (let i = 0; i < length; i++) {
            const randomIndex = crypto.randomInt(0, charset.length);
            password += charset[randomIndex];
        }

        return password;
    }

async createMember(
    createMemberDto: CreateMemberDto
): Promise<IMemberResponse & { tempPassword?: string }> {
    try {
        const {
            userId,
            email,
            password: providedPassword,
            ...rest
        } = createMemberDto;

        this.logger.log('=== CREATE MEMBER REQUEST ===');
        this.logger.log(`User ID: ${userId}`);
        this.logger.log(`Email: ${email}`);
        this.logger.log(`Password provided: ${!!providedPassword}`);

        // Validate required fields
        if (!userId) {
            throw new BadRequestException('User ID is required');
        }

        if (!email) {
            throw new BadRequestException('Email is required');
        }

        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            this.logger.error(`❌ Email validation failed for: ${email}`);
            throw new BadRequestException('Invalid email format');
        }
        this.logger.log('✅ Email format validated successfully');

        // Check if email already exists in users table
        const existingUser = await this.userModel.findOne({
            where: { email }
        });

        if (existingUser) {
            this.logger.error(
                `❌ Email already exists in users table: ${email}`
            );
            throw new ConflictException(
                `A user with email '${email}' already exists`
            );
        }
        this.logger.log('✅ Email not found in users table');

        // Check if adding user exists
        const addingUser = await this.userModel.findByPk(userId);
        if (!addingUser) {
            this.logger.error(`❌ User not found with ID: ${userId}`);
            throw new NotFoundException(
                `User with ID '${userId}' not found`
            );
        }
        this.logger.log(
            `✅ Adding user found: ${addingUser.email || addingUser.id}`
        );

        // Check for duplicate member (email + phone + project)
        if (rest.projectId) {
            const duplicateOnProject = await this.memberModel.findOne({
                where: {
                    email,
                    phoneNumber: rest.phoneNumber,
                    projectId: rest.projectId
                }
            });

            if (duplicateOnProject) {
                this.logger.error(
                    `❌ Duplicate found: email=${email}, phone=${rest.phoneNumber}, project=${rest.projectId}`
                );
                throw new ConflictException(
                    `A member with the same email '${email}' and phone '${rest.phoneNumber}' already exists in this project`
                );
            }

            this.logger.log(
                '✅ No member with same email + phone + projectId found'
            );
        }

        // Generate secure password if not provided
        const tempPassword =
            providedPassword || this.generateSecurePassword();

        if (providedPassword) {
            this.logger.log(
                `📝 Using provided password (length: ${providedPassword.length})`
            );
        } else {
            this.logger.log(
                `🔑 Generated temporary password: ${tempPassword}`
            );
            this.logger.log(`🔑 Password length: ${tempPassword.length}`);
            this.logger.log(
                `🔑 Contains uppercase: ${/[A-Z]/.test(tempPassword)}`
            );
            this.logger.log(
                `🔑 Contains lowercase: ${/[a-z]/.test(tempPassword)}`
            );
            this.logger.log(
                `🔑 Contains numbers: ${/[0-9]/.test(tempPassword)}`
            );
            this.logger.log(
                `🔑 Contains special chars: ${/[^A-Za-z0-9]/.test(tempPassword)}`
            );
        }

        // Hash the password
        const hashedPassword = await bcrypt.hash(tempPassword, 10);
        this.logger.log(
            `🔒 Password hashed successfully (hash length: ${hashedPassword.length})`
        );

        // Prepare member data
        const memberData = {
            userId,
            email,
            password: hashedPassword,
            firstName: rest.firstName,
            lastName: rest.lastName,
            isActive: rest.isActive !== undefined ? rest.isActive : true,
            phoneNumber: rest.phoneNumber,
            region: rest.region,
            departmentId: rest.departmentId,
            skillTypeId: rest.skillTypeId,
            skillId: Array.isArray(rest.skillId)
                ? rest.skillId
                : rest.skillId
                  ? [rest.skillId]
                  : [],
            roleId: rest.roleId,
            domainKnowledge: rest.domainKnowledge,
            trainingStatus: rest.trainingStatus,
            proficiencyLevel: rest.proficiencyLevel,
            designationId: rest.designationId,
            projectId: rest.projectId,
            title: rest.title
        };

        this.logger.log('📋 Member data prepared:');
        this.logger.log(`  - Email: ${memberData.email}`);
        this.logger.log(`  - First Name: ${memberData.firstName}`);
        this.logger.log(`  - Last Name: ${memberData.lastName}`);
        this.logger.log(`  - Phone: ${memberData.phoneNumber}`);
        this.logger.log(`  - Project: ${memberData.projectId}`);
        this.logger.log(`  - DepartmentID: ${memberData.departmentId}`);

        // Create the member
        const member = await this.memberModel.create(memberData);
        this.logger.log(
            `✅ Member created successfully with ID: ${member.id}`
        );

        // Send welcome email asynchronously (fire and forget)
        if (!providedPassword && rest.firstName) {
            this.logger.log(
                `📧 Scheduling welcome email to: ${email}`
            );

            // Send email asynchronously without waiting
            this.sendWelcomeEmailAsync(
                email,
                tempPassword,
                rest.firstName,
                member.id,
                userId,
                rest.lastName
            ).catch((error) => {
                // Log error but don't throw - this is completely non-blocking
                const errorMsg = error instanceof Error 
                    ? error.message 
                    : String(error);
                this.logger.error(
                    `❌ Async email send failed for ${email}: ${errorMsg}`
                );
            });

            this.logger.log('✅ Welcome email queued for sending');
        } else {
            this.logger.log(
                '⚠️ Skipping welcome email (password provided or no first name)'
            );
        }

        // Prepare response
        const response = member.toJSON();

        const finalResponse = {
            ...response,
            ...(!providedPassword && { tempPassword })
        };

        this.logger.log('=== CREATE MEMBER SUCCESS ===');
        return finalResponse;
    } catch (error) {
        this.logger.error('=== CREATE MEMBER ERROR ===');
        this.logger.error(`Error type: ${error.constructor.name}`);
        this.logger.error(`Error message: ${error.message}`);

        // Re-throw known exceptions
        if (
            error instanceof NotFoundException ||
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
                'A member with this email already exists'
            );
        }

        if (error.name === 'SequelizeForeignKeyConstraintError') {
            throw new BadRequestException(
                'Invalid user ID or referenced data does not exist'
            );
        }

        // Generic error
        throw new InternalServerErrorException(
            `Failed to create member: ${error.message}`
        );
    }
}

/**
 * Send welcome email asynchronously with timeout protection
 */
private async sendWelcomeEmailAsync(
    email: string,
    tempPassword: string,
    firstName: string,
    memberId: string,
    userId: string,
    lastName?: string
): Promise<void> {
    try {
        this.logger.log(`📧 Attempting to send welcome email to: ${email}`);

        // Create a timeout promise
        const timeoutPromise = new Promise<never>((_, reject) => {
            setTimeout(() => {
                reject(new Error('Email send timeout after 10 seconds'));
            }, 10000); // 10 second timeout
        });

        // Race between email sending and timeout
        const emailPromise = this.emailService.sendWelcomeEmail(
            email,
            tempPassword,
            firstName,
            memberId,
            userId,
            lastName
        );

        const emailSent = await Promise.race([emailPromise, timeoutPromise]);

        if (emailSent) {
            this.logger.log(`✅ Welcome email sent successfully to ${email}`);
        } else {
            this.logger.warn(
                `⚠️ Welcome email failed to send to ${email} (service returned false)`
            );
        }
    } catch (error) {
        const errorMsg = error instanceof Error 
            ? error.message 
            : String(error);
        const errorStack = error instanceof Error 
            ? error.stack 
            : undefined;

        // Just log the error - don't throw
        this.logger.error(
            `❌ Failed to send welcome email to ${email}: ${errorMsg}`,
            errorStack
        );
        
        // Log specific timeout errors
        if (errorMsg.includes('timeout') || errorMsg.includes('ETIMEDOUT')) {
            this.logger.warn(
                `⏱️ Email service timed out for ${email} - member was created successfully`
            );
        }
    }
}

    async findAllMembers(userId: string): Promise<IMemberResponse[]> {
        if (!userId) {
            throw new BadRequestException('User ID is required');
        }

        try {
            const members = await this.memberModel.findAll({
                where: { userId },
                include: [
                    {
                        model: Role,
                        as: 'roles',
                        through: { attributes: [] }
                    }
                ]
            });

            return members.map((member) => ({
                ...member.toJSON(),
                roles:
                    member.roles?.map((role) => ({
                        ...role.toJSON()
                    })) || []
            }));
        } catch (error) {
            throw new InternalServerErrorException(
                `Failed to fetch members: ${error.message}`
            );
        }
    }

    async findMemberById(
        id: string,
        userId?: string
    ): Promise<IMemberResponse> {
        if (!id) {
            throw new BadRequestException('Member ID is required');
        }

        try {
            const whereClause: any = { id };
            if (userId) {
                whereClause.userId = userId;
            }

            const member = await this.memberModel.findOne({
                where: whereClause,
                include: [
                    {
                        model: Role,
                        as: 'roles',
                        through: { attributes: [] }
                    }
                ]
            });

            if (!member) {
                throw new NotFoundException(`Member with ID '${id}' not found`);
            }

            return {
                ...member.toJSON(),
                roles:
                    member.roles?.map((role) => ({
                        ...role.toJSON()
                    })) || []
            };
        } catch (error) {
            if (
                error instanceof NotFoundException ||
                error instanceof BadRequestException
            ) {
                throw error;
            }
            throw new InternalServerErrorException(
                `Failed to find member: ${error.message}`
            );
        }
    }

    async updateMember(
        id: string,
        userId: string | undefined,
        updateMemberDto: UpdateMemberDto
    ): Promise<IMemberResponse> {
        try {
            if (!id) {
                throw new BadRequestException('Member ID is required');
            }

            // Build where clause based on whether userId is provided
            const whereClause: any = { id };
            if (userId !== undefined && userId !== null) {
                whereClause.userId = userId;
            }

            const member = await this.memberModel.findOne({
                where: whereClause
            });

            if (!member) {
                if (userId) {
                    throw new NotFoundException(
                        `Member with ID '${id}' not found or access denied`
                    );
                } else {
                    throw new NotFoundException(
                        `Member with ID '${id}' not found`
                    );
                }
            }

            // Check for email conflicts if email is being updated
            if (
                updateMemberDto.email &&
                updateMemberDto.email !== member.email
            ) {
                const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                if (!emailRegex.test(updateMemberDto.email)) {
                    throw new BadRequestException('Invalid email format');
                }

                const emailCheckWhere: any = { email: updateMemberDto.email };
                if (member.userId) {
                    emailCheckWhere.userId = member.userId;
                }

                const existingMember = await this.memberModel.findOne({
                    where: emailCheckWhere
                });
                if (existingMember && existingMember.id !== member.id) {
                    throw new ConflictException(
                        `A member with email '${updateMemberDto.email}' already exists`
                    );
                }
            }

            // ✅ Normalize skillId to always be an array
            if ('skillId' in updateMemberDto) {
                updateMemberDto.skillId = Array.isArray(updateMemberDto.skillId)
                    ? updateMemberDto.skillId
                    : updateMemberDto.skillId
                      ? [updateMemberDto.skillId] // wrap single UUID in array
                      : []; // default empty array if undefined
            }

            // Update member
            await member.update(updateMemberDto);

            // Get fresh member data after update
            const updatedMember = await this.memberModel.findOne({
                where: { id },
                include: [
                    {
                        model: Role,
                        as: 'roles',
                        through: { attributes: [] }
                    }
                ]
            });

            if (!updatedMember) {
                throw new InternalServerErrorException(
                    'Member data could not be retrieved after update'
                );
            }

            return {
                ...updatedMember.toJSON(),
                roles:
                    updatedMember.roles?.map((role) => ({
                        ...role.toJSON()
                    })) || []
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
                    'A member with this email already exists'
                );
            }

            if (error.name === 'SequelizeDatabaseError') {
                throw new InternalServerErrorException(
                    'Database error occurred while updating member'
                );
            }

            throw new InternalServerErrorException(
                `Failed to update member: ${error.message}`
            );
        }
    }

async deleteMember(
    id: string,
    userId?: string
): Promise<{ success: boolean; message: string; wasDeleted: boolean }> {
    try {
        if (!id) {
            throw new BadRequestException('Member ID is required');
        }

        // Build where clause based on whether userId is provided
        const whereClause: any = { id };
        if (userId !== undefined && userId !== null) {
            whereClause.userId = userId;
        }

        const member = await this.memberModel.findOne({
            where: whereClause
        });

        if (!member) {
            return {
                success: true,
                message: `Member with ID '${id}' was already deleted or does not exist`,
                wasDeleted: false
            };
        }

        // ✅ Check if sequelize is available
        if (!this.memberModel.sequelize) {
            throw new InternalServerErrorException('Database connection not available');
        }

        // ✅ Start a transaction to ensure atomicity
        const transaction = await this.memberModel.sequelize.transaction();

        try {
            // ✅ Find all groups that contain this member
            const { Op } = require('sequelize');
            const groupsWithMember = await this.groupModel.findAll({
                where: {
                    memberIds: {
                        [Op.contains]: [id] // Find groups where memberIds array contains this member's id
                    }
                },
                transaction
            });

            // ✅ Remove the member ID from each group's memberIds array
            for (const group of groupsWithMember) {
                const groupData = group.toJSON() as any;
                const updatedMemberIds = (groupData.memberIds || []).filter(
                    (memberId: string) => memberId !== id
                );
                
                await group.update(
                    { memberIds: updatedMemberIds },
                    { transaction }
                );

                // ✅ Also update the junction table if you're using it
                const membersToRemove = await this.memberModel.findAll({
                    where: { id },
                    transaction
                });
                
                if (membersToRemove.length > 0) {
                    await (group as any).$remove('members', membersToRemove, { transaction });
                }

                this.logger.log(
                    ` Removed member ${id} from group ${groupData.id} (${groupData.name})`
                );
            }

            await member.destroy({ transaction });

            // Commit the transaction
            await transaction.commit();

            this.logger.log(
                ` Member ${id} deleted successfully and removed from ${groupsWithMember.length} group(s)`
            );

            return {
                success: true,
                message: `Member deleted successfully and removed from ${groupsWithMember.length} group(s)`,
                wasDeleted: true
            };
        } catch (error) {
            //  Rollback transaction on error
            await transaction.rollback();
            throw error;
        }
    } catch (error) {
        if (error instanceof BadRequestException) {
            throw error;
        }

        if (error.name === 'SequelizeForeignKeyConstraintError') {
            throw new BadRequestException(
                `Cannot delete member due to existing related records. Please remove associated roles first.`
            );
        }

        if (error.name === 'SequelizeDatabaseError') {
            throw new InternalServerErrorException(
                `Database error occurred while deleting member`
            );
        }

        throw new InternalServerErrorException(
            `Failed to delete member: ${error.message}`
        );
    }
}
    async assignRoleToMember(
        memberId: string,
        userId: string,
        assignRoleDto: AssignRoleToMemberDto
    ): Promise<IMemberResponse> {
        if (!memberId) {
            throw new BadRequestException('Member ID is required');
        }

        if (!userId) {
            throw new BadRequestException('User ID is required');
        }

        try {
            const { roleId } = assignRoleDto;

            if (!roleId) {
                throw new BadRequestException('Role ID is required');
            }

            const member = await this.memberModel.findOne({
                where: { id: memberId, userId }
            });
            if (!member) {
                throw new NotFoundException(
                    `Member with ID '${memberId}' not found or access denied`
                );
            }

            const role = await this.rolesService.findRoleById(roleId, userId);
            if (!role) {
                throw new NotFoundException(
                    `Role with ID '${roleId}' not found`
                );
            }

            const existingAssignment = await this.memberRoleModel.findOne({
                where: { memberId, roleId }
            });
            if (existingAssignment) {
                throw new ConflictException(
                    `Role '${role.name}' is already assigned to this member`
                );
            }

            await this.memberRoleModel.create({ memberId, roleId });
            return this.getMemberRoles(memberId, userId);
        } catch (error) {
            if (
                error instanceof NotFoundException ||
                error instanceof ConflictException ||
                error instanceof BadRequestException
            ) {
                throw error;
            }
            throw new InternalServerErrorException(
                `Failed to assign role: ${error.message}`
            );
        }
    }

    async removeRoleFromMember(
        memberId: string,
        userId: string,
        roleId: string
    ): Promise<IMemberResponse> {
        if (!memberId) {
            throw new BadRequestException('Member ID is required');
        }

        if (!userId) {
            throw new BadRequestException('User ID is required');
        }

        if (!roleId) {
            throw new BadRequestException('Role ID is required');
        }

        try {
            const member = await this.memberModel.findOne({
                where: { id: memberId, userId }
            });
            if (!member) {
                throw new NotFoundException(
                    `Member with ID '${memberId}' not found or access denied`
                );
            }

            const assignment = await this.memberRoleModel.findOne({
                where: { memberId, roleId }
            });
            if (!assignment) {
                throw new NotFoundException(
                    `Role is not assigned to this member`
                );
            }

            await assignment.destroy();
            return this.getMemberRoles(memberId, userId);
        } catch (error) {
            if (
                error instanceof NotFoundException ||
                error instanceof BadRequestException
            ) {
                throw error;
            }
            throw new InternalServerErrorException(
                `Failed to remove role: ${error.message}`
            );
        }
    }

    async getMemberRoles(
        memberId: string,
        userId: string
    ): Promise<IMemberResponse> {
        if (!memberId) {
            throw new BadRequestException('Member ID is required');
        }

        if (!userId) {
            throw new BadRequestException('User ID is required');
        }

        try {
            const member = await this.memberModel.findOne({
                where: { id: memberId, userId },
                include: [
                    {
                        model: Role,
                        as: 'roles',
                        through: { attributes: [] }
                    }
                ]
            });

            if (!member) {
                throw new NotFoundException(
                    `Member with ID '${memberId}' not found or access denied`
                );
            }

            const rolesResponse: IRoleResponse[] = [];

            if (member.roles) {
                for (const role of member.roles) {
                    rolesResponse.push({
                        ...role.toJSON()
                    });
                }
            }

            return {
                ...member.toJSON(),
                roles: rolesResponse
            };
        } catch (error) {
            if (
                error instanceof NotFoundException ||
                error instanceof BadRequestException
            ) {
                throw error;
            }
            throw new InternalServerErrorException(
                `Failed to get member roles: ${error.message}`
            );
        }
    }

    /**
     * Reset member password - verify current password and set new one
     */
    async resetMemberPassword(
        memberId: string,
        userId: string,
        currentPassword: string,
        newPassword: string
    ): Promise<{ success: boolean; message: string }> {
        try {
            // Validation
            if (!memberId) {
                throw new BadRequestException('Member ID is required');
            }

            if (!userId) {
                throw new BadRequestException('User ID is required');
            }

            if (!currentPassword) {
                throw new BadRequestException('Current password is required');
            }

            if (!newPassword) {
                throw new BadRequestException('New password is required');
            }

            // Validate new password strength
            const passwordRegex =
                /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;
            if (!passwordRegex.test(newPassword)) {
                throw new BadRequestException(
                    'New password must be at least 8 characters and contain uppercase, lowercase, number, and special character'
                );
            }

            // Find member with userId verification
            const member = await this.memberModel.findOne({
                where: {
                    id: memberId,
                    userId: userId // Verify the member belongs to this user
                }
            });

            if (!member) {
                throw new NotFoundException(
                    `Member not found or does not belong to the specified user`
                );
            }

            // Verify current password
            const isPasswordValid = await bcrypt.compare(
                currentPassword,
                member.password
            );
            if (!isPasswordValid) {
                throw new UnauthorizedException(
                    'Current password is incorrect'
                );
            }

            // Check if new password is same as current
            const isSamePassword = await bcrypt.compare(
                newPassword,
                member.password
            );
            if (isSamePassword) {
                throw new BadRequestException(
                    'New password must be different from current password'
                );
            }

            // Hash new password
            const hashedPassword = await bcrypt.hash(newPassword, 10);

            // Update member password
            await member.update({ password: hashedPassword });

            this.logger.log(
                `✅ Password reset successful for member: ${member.email} (ID: ${memberId})`
            );

            return {
                success: true,
                message: `Password has been reset successfully`
            };
        } catch (error) {
            this.logger.error(
                `❌ Password reset failed: ${error.message}`,
                error.stack
            );

            if (
                error instanceof NotFoundException ||
                error instanceof BadRequestException ||
                error instanceof UnauthorizedException
            ) {
                throw error;
            }

            throw new InternalServerErrorException(
                `Failed to reset password: ${error.message}`
            );
        }
    }

    async getMembersByProjectId(projectId: string) {
        if (!projectId) {
            throw new BadRequestException('Project ID is required');
        }

        try {
            const members = await this.memberModel.findAll({
                where: { projectId },
                include: [
                    {
                        model: Department,
                        as: 'department',
                        attributes: ['id', 'title', 'description', 'status']
                    }
                ]
            });

            // Transform the data to include department as a property
            return members.map((member) => {
                const memberData = member.toJSON() as any;
                return {
                    ...memberData,
                    department: memberData.department?.title || null,
                    departmentDetails: memberData.department || null
                };
            });
        } catch (error) {
            throw new InternalServerErrorException(
                `Failed to fetch members: ${error.message}`
            );
        }
    }
}
