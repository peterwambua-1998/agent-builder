import { Controller } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';
import { TeamMembersService } from './team-members.service';
import type { CreateTeamMemberDto } from './dto/create-team-member.dto';
import type { UpdateTeamMemberDto } from './dto/update-team-member.dto';
import type { CreateProjectPermissionDto } from './dto/create-project-permission.dto';
import { ResponseUtil } from '../common/utils/response.util';

@Controller()
export class TeamMembersController {
    constructor(private readonly teamMembersService: TeamMembersService) {}

    // Team Members
    @MessagePattern('subscription.team-members.create')
    async create(data: {
        createTeamMemberDto: CreateTeamMemberDto;
        authorization?: string;
        userId: string;
    }) {
        try {
            console.log('Incoming create team member data:', data);
            const result = await this.teamMembersService.create(
                data.createTeamMemberDto,
                data.userId
            );
            console.log('Created team member:', result);
            return ResponseUtil.success(
                result,
                'Team member created successfully',
                201
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to create team member',
                error.message,
                400
            );
        }
    }

    @MessagePattern('subscription.team-members.findBySubscriber')
    async findBySubscriber(data: {
        subscriberId: number;
        authorization?: string;
        userId?: string;
    }) {
        try {
            const result = await this.teamMembersService.findBySubscriber(
                data.subscriberId,
                data.userId
            );
            return ResponseUtil.success(
                result,
                'Team members retrieved successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to retrieve team members',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.team-members.findActiveBySubscriber')
    async findActiveBySubscriber(data: {
        subscriberId: number;
        authorization?: string;
        userId?: string;
    }) {
        try {
            const result = await this.teamMembersService.findActiveBySubscriber(
                data.subscriberId,
                data.userId
            );
            return ResponseUtil.success(
                result,
                'Active team members retrieved successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to retrieve active team members',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.team-members.findByEmail')
    async findByEmail(data: {
        subscriberId: number;
        email: string;
        authorization?: string;
        userId?: string;
    }) {
        try {
            const result = await this.teamMembersService.findByEmail(
                data.subscriberId,
                data.email,
                data.userId
            );
            if (!result) {
                return ResponseUtil.error('Team member not found', null, 404);
            }
            return ResponseUtil.success(
                result,
                'Team member retrieved successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to retrieve team member',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.team-members.findOne')
    async findOne(data: {
        id: number;
        authorization?: string;
        userId?: string;
    }) {
        try {
            const result = await this.teamMembersService.findOne(
                data.id,
                data.userId
            );
            if (!result) {
                return ResponseUtil.error('Team member not found', null, 404);
            }
            return ResponseUtil.success(
                result,
                'Team member retrieved successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to retrieve team member',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.team-members.update')
    async update(data: {
        id: number;
        updateTeamMemberDto: UpdateTeamMemberDto;
        authorization?: string;
        userId: string;
    }) {
        try {
            const result = await this.teamMembersService.update(
                data.id,
                data.updateTeamMemberDto,
                data.userId
            );
            if (!result) {
                return ResponseUtil.error('Team member not found', null, 404);
            }
            return ResponseUtil.success(
                result,
                'Team member updated successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to update team member',
                error.message,
                400
            );
        }
    }

    @MessagePattern('subscription.team-members.updateLastLogin')
    async updateLastLogin(data: {
        id: number;
        authorization?: string;
        userId: string;
    }) {
        try {
            const result = await this.teamMembersService.updateLastLogin(
                data.id,
                data.userId
            );
            if (!result) {
                return ResponseUtil.error('Team member not found', null, 404);
            }
            return ResponseUtil.success(
                result,
                'Team member last login updated successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to update team member last login',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.team-members.suspend')
    async suspend(data: {
        id: number;
        authorization?: string;
        userId: string;
    }) {
        try {
            const result = await this.teamMembersService.suspend(
                data.id,
                data.userId
            );
            if (!result) {
                return ResponseUtil.error('Team member not found', null, 404);
            }
            return ResponseUtil.success(
                result,
                'Team member suspended successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to suspend team member',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.team-members.activate')
    async activate(data: {
        id: number;
        authorization?: string;
        userId: string;
    }) {
        try {
            const result = await this.teamMembersService.activate(
                data.id,
                data.userId
            );
            if (!result) {
                return ResponseUtil.error('Team member not found', null, 404);
            }
            return ResponseUtil.success(
                result,
                'Team member activated successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to activate team member',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.team-members.remove')
    async remove(data: { id: number; authorization?: string; userId: string }) {
        try {
            const result = await this.teamMembersService.remove(
                data.id,
                data.userId
            );
            if (!result) {
                return ResponseUtil.error('Team member not found', null, 404);
            }
            return ResponseUtil.success(
                null,
                'Team member deleted successfully',
                204
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to delete team member',
                error.message,
                500
            );
        }
    }

    // Project Permissions
    @MessagePattern('subscription.project-permissions.create')
    async createProjectPermission(data: {
        createProjectPermissionDto: CreateProjectPermissionDto;
        authorization?: string;
        userId: string;
    }) {
        try {
            const result =
                await this.teamMembersService.createProjectPermission(
                    data.createProjectPermissionDto,
                    data.userId
                );
            return ResponseUtil.success(
                result,
                'Project permission created successfully',
                201
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to create project permission',
                error.message,
                400
            );
        }
    }

    @MessagePattern('subscription.project-permissions.findByTeamMember')
    async findProjectPermissionsByTeamMember(data: {
        teamMemberId: number;
        authorization?: string;
        userId?: string;
    }) {
        try {
            const result =
                await this.teamMembersService.findProjectPermissionsByTeamMember(
                    data.teamMemberId,
                    data.userId
                );
            return ResponseUtil.success(
                result,
                'Project permissions retrieved successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to retrieve project permissions',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.project-permissions.findByProject')
    async findProjectPermissionsByProject(data: {
        projectId: number;
        authorization?: string;
        userId?: string;
    }) {
        try {
            const result =
                await this.teamMembersService.findProjectPermissionsByProject(
                    data.projectId,
                    data.userId
                );
            return ResponseUtil.success(
                result,
                'Project permissions retrieved successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to retrieve project permissions',
                error.message,
                500
            );
        }
    }

    @MessagePattern('subscription.project-permissions.update')
    async updateProjectPermission(data: {
        projectId: number;
        teamMemberId: number;
        permissionLevel: string;
        authorization?: string;
        userId: string;
    }) {
        try {
            const result =
                await this.teamMembersService.updateProjectPermission(
                    data.projectId,
                    data.teamMemberId,
                    data.permissionLevel,
                    data.userId
                );
            if (!result) {
                return ResponseUtil.error(
                    'Project permission not found',
                    null,
                    404
                );
            }
            return ResponseUtil.success(
                result,
                'Project permission updated successfully'
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to update project permission',
                error.message,
                400
            );
        }
    }

    @MessagePattern('subscription.project-permissions.remove')
    async removeProjectPermission(data: {
        projectId: number;
        teamMemberId: number;
        authorization?: string;
        userId: string;
    }) {
        try {
            const result =
                await this.teamMembersService.removeProjectPermission(
                    data.projectId,
                    data.teamMemberId,
                    data.userId
                );
            if (!result) {
                return ResponseUtil.error(
                    'Project permission not found',
                    null,
                    404
                );
            }
            return ResponseUtil.success(
                null,
                'Project permission removed successfully',
                204
            );
        } catch (error) {
            return ResponseUtil.error(
                'Failed to remove project permission',
                error.message,
                500
            );
        }
    }
}
