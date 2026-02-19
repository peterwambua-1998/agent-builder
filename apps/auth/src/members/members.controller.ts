import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { MembersService } from './members.service';
import {
    CreateMemberDto,
    AssignRoleToMemberDto
} from 'apps/auth/src/members/dto/member.dto';

@Controller()
export class MembersController {
    constructor(private readonly membersService: MembersService) {}

    @MessagePattern('members.create')
    async create(@Payload() payload: CreateMemberDto) {
        try {
            const result = await this.membersService.createMember(payload);
            return {
                success: true,
                data: result,
                message: 'Member created successfully!'
            };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to create member',
                statusCode: error.status || 500
            };
        }
    }

    @MessagePattern('members.findAll')
    async findAll(@Payload('userId') userId: string) {
        try {
            const members = await this.membersService.findAllMembers(userId);
            return { success: true, data: members };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to fetch members',
                statusCode: error.status || 500
            };
        }
    }

    @MessagePattern('members.findAll.ByProjectId')
    async getMembersByProjectId(@Payload() data: { projectId: string }) {
        console.log('data', data);

        try {
            const members = await this.membersService.getMembersByProjectId(
                data.projectId
            );
            return members;
        } catch (error) {
            throw error;
        }
    }

    @MessagePattern('members.findOne')
    async findOne(@Payload() payload: { id: string; userId: string }) {
        try {
            const member = await this.membersService.findMemberById(
                payload.id,
                payload.userId
            );
            return { success: true, data: member };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to find member',
                statusCode: error.status || 500
            };
        }
    }

    @MessagePattern('members.update')
    async update(@Payload() payload: any) {
        try {
            const result = await this.membersService.updateMember(
                payload.id,
                payload.userId,
                payload.data
            );
            return {
                success: true,
                data: result,
                message: 'Member updated successfully!'
            };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to update member',
                statusCode: error.status || 500
            };
        }
    }

    @MessagePattern('members.delete')
    async delete(@Payload() payload: any) {
        try {
            const result = await this.membersService.deleteMember(
                payload.id,
                payload.userId
            );
            return {
                success: true,
                data: result,
                message: 'Member deleted successfully!'
            };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to delete member',
                statusCode: error.status || 500
            };
        }
    }

    @MessagePattern('members.assignRole')
    async assignRole(
        @Payload()
        payload: {
            memberId: string;
            userId: string;
            data: AssignRoleToMemberDto;
        }
    ) {
        try {
            const result = await this.membersService.assignRoleToMember(
                payload.memberId,
                payload.userId,
                payload.data
            );
            return {
                success: true,
                data: result,
                message: 'Role assigned successfully!'
            };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to assign role',
                statusCode: error.status || 500
            };
        }
    }

    @MessagePattern('members.removeRole')
    async removeRole(
        @Payload() payload: { memberId: string; userId: string; roleId: string }
    ) {
        try {
            const result = await this.membersService.removeRoleFromMember(
                payload.memberId,
                payload.userId,
                payload.roleId
            );
            return {
                success: true,
                data: result,
                message: 'Role removed successfully!'
            };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to remove role',
                statusCode: error.status || 500
            };
        }
    }

    @MessagePattern('members.getPermissions')
    async getPermissions(
        @Payload() payload: { memberId: string; userId: string }
    ) {
        try {
            const permissions = await this.membersService.getMemberRoles(
                payload.memberId,
                payload.userId
            );
            return { success: true, data: permissions };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to get permissions',
                statusCode: error.status || 500
            };
        }
    }

    @MessagePattern('members.resetPassword')
    async resetPassword(
        @Payload()
        payload: {
            memberId: string;
            userId: string;
            currentPassword: string;
            newPassword: string;
        }
    ) {
        try {
            const result = await this.membersService.resetMemberPassword(
                payload.memberId,
                payload.userId,
                payload.currentPassword,
                payload.newPassword
            );
            return {
                success: true,
                data: result,
                message: 'Password reset successfully!'
            };
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to reset password',
                statusCode: error.status || 500
            };
        }
    }
}
