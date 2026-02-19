import { Injectable } from '@nestjs/common';
import { SubscriberTeamMember } from './models/subscriber-team-member.model';
import { ProjectPermission } from './models/project-permission.model';
import { Subscriber } from '../subscribers/models/subscriber.model';
import type { CreateTeamMemberDto } from './dto/create-team-member.dto';
import type { UpdateTeamMemberDto } from './dto/update-team-member.dto';
import type { CreateProjectPermissionDto } from './dto/create-project-permission.dto';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class TeamMembersService {
    constructor(
        @InjectModel(SubscriberTeamMember)
        private readonly teamMemberModel: typeof SubscriberTeamMember,

        @InjectModel(ProjectPermission)
        private readonly projectPermissionModel: typeof ProjectPermission
    ) {}

    // Team Members CRUD
    async create(
        createTeamMemberDto: CreateTeamMemberDto,
        userId: string
    ): Promise<SubscriberTeamMember> {
        const payload = {
            userid: userId,
            subscriber_id: createTeamMemberDto.subscriber_id,
            email: createTeamMemberDto.email,
            first_name: createTeamMemberDto.first_name,
            last_name: createTeamMemberDto.last_name,
            role: createTeamMemberDto.role,
            status: 'active'
        };
        return this.teamMemberModel.create(payload);
    }

    async findBySubscriber(
        subscriberId: number,
        userId: string | undefined
    ): Promise<SubscriberTeamMember[]> {
        const whereClause: any = { subscriber_id: subscriberId };

        // Include userId filter if provided
        if (userId) {
            whereClause.userId = userId;
        }

        return this.teamMemberModel.findAll({
            where: whereClause,
            include: [
                { model: Subscriber, as: 'subscriber' },
                { model: ProjectPermission, as: 'project_permissions' }
            ],
            order: [['createdAt', 'DESC']]
        });
    }

    async findActiveBySubscriber(
        subscriberId: number,
        userId: string | undefined
    ): Promise<SubscriberTeamMember[]> {
        const whereClause: any = {
            subscriber_id: subscriberId,
            status: 'active'
        };

        // Include userId filter if provided
        if (userId) {
            whereClause.userId = userId;
        }

        return this.teamMemberModel.findAll({
            where: whereClause,
            include: [
                { model: Subscriber, as: 'subscriber' },
                { model: ProjectPermission, as: 'project_permissions' }
            ],
            order: [['createdAt', 'DESC']]
        });
    }

    async findByEmail(
        subscriberId: number,
        email: string,
        userId: string | undefined
    ): Promise<SubscriberTeamMember | null> {
        const whereClause: any = {
            subscriber_id: subscriberId,
            email
        };

        // Include userId filter if provided
        if (userId) {
            whereClause.userId = userId;
        }

        return this.teamMemberModel.findOne({
            where: whereClause,
            include: [
                { model: Subscriber, as: 'subscriber' },
                { model: ProjectPermission, as: 'project_permissions' }
            ]
        });
    }

    async findOne(
        id: number,
        userId?: string
    ): Promise<SubscriberTeamMember | null> {
        const whereClause: any = { id };

        if (userId) {
            whereClause.userId = userId;
        }

        return this.teamMemberModel.findOne({
            where: whereClause,
            include: [
                { model: Subscriber, as: 'subscriber' },
                { model: ProjectPermission, as: 'project_permissions' }
            ]
        });
    }

    async update(
        id: number,
        updateTeamMemberDto: UpdateTeamMemberDto,
        userId: string
    ): Promise<SubscriberTeamMember | null> {
        const whereClause: any = { id };

        // Include userId filter for security
        if (userId) {
            whereClause.userId = userId;
        }

        const [affectedCount] = await this.teamMemberModel.update(
            updateTeamMemberDto,
            {
                where: whereClause
            }
        );
        if (affectedCount === 0) {
            return null;
        }
        return this.findOne(id, userId);
    }

    async updateLastLogin(
        id: number,
        userId: string
    ): Promise<SubscriberTeamMember | null> {
        const whereClause: any = { id };

        // Include userId filter for security
        if (userId) {
            whereClause.userId = userId;
        }

        const [affectedCount] = await this.teamMemberModel.update(
            { last_login_at: new Date() },
            { where: whereClause }
        );
        if (affectedCount === 0) {
            return null;
        }
        return this.findOne(id, userId);
    }

    async suspend(
        id: number,
        userId: string
    ): Promise<SubscriberTeamMember | null> {
        const whereClause: any = { id };

        // Include userId filter for security
        if (userId) {
            whereClause.userId = userId;
        }

        const [affectedCount] = await this.teamMemberModel.update(
            { status: 'suspended' },
            { where: whereClause }
        );
        if (affectedCount === 0) {
            return null;
        }
        return this.findOne(id, userId);
    }

    async activate(
        id: number,
        userId: string
    ): Promise<SubscriberTeamMember | null> {
        const whereClause: any = { id };

        // Include userId filter for security
        if (userId) {
            whereClause.userId = userId;
        }

        const [affectedCount] = await this.teamMemberModel.update(
            { status: 'active' },
            { where: whereClause }
        );
        if (affectedCount === 0) {
            return null;
        }
        return this.findOne(id, userId);
    }

    async remove(id: number, userId: string): Promise<boolean> {
        const whereClause: any = { id };

        // Include userId filter for security
        if (userId) {
            whereClause.userId = userId;
        }

        const affectedCount = await this.teamMemberModel.destroy({
            where: whereClause
        });
        return affectedCount > 0;
    }

    // Project Permissions CRUD
    async createProjectPermission(
        createProjectPermissionDto: CreateProjectPermissionDto,
        userId: string
    ): Promise<ProjectPermission> {
        const payload = {
            ...createProjectPermissionDto,
            userId
        };
        // Fixed: Remove the { data: } wrapper
        return this.projectPermissionModel.create(payload);
    }

    async findProjectPermissionsByTeamMember(
        teamMemberId: number,
        userId: string | undefined
    ): Promise<ProjectPermission[]> {
        const whereClause: any = { team_member_id: teamMemberId };

        // Include userId filter if provided
        if (userId) {
            whereClause.userId = userId;
        }

        return this.projectPermissionModel.findAll({
            where: whereClause,
            include: [{ model: SubscriberTeamMember, as: 'team_member' }]
        });
    }

    async findProjectPermissionsByProject(
        projectId: number,
        userId: string | undefined
    ): Promise<ProjectPermission[]> {
        const whereClause: any = { project_id: projectId };

        // Include userId filter if provided
        if (userId) {
            whereClause.userId = userId;
        }

        return this.projectPermissionModel.findAll({
            where: whereClause,
            include: [{ model: SubscriberTeamMember, as: 'team_member' }]
        });
    }

    async updateProjectPermission(
        projectId: number,
        teamMemberId: number,
        permissionLevel: string,
        userId: string
    ): Promise<ProjectPermission | null> {
        const whereClause: any = {
            project_id: projectId,
            team_member_id: teamMemberId
        };

        // Include userId filter for security
        if (userId) {
            whereClause.userId = userId;
        }

        const [affectedCount] = await this.projectPermissionModel.update(
            { permission_level: permissionLevel },
            { where: whereClause }
        );
        if (affectedCount === 0) {
            return null;
        }
        return this.projectPermissionModel.findOne({
            where: whereClause,
            include: [{ model: SubscriberTeamMember, as: 'team_member' }]
        });
    }

    async removeProjectPermission(
        projectId: number,
        teamMemberId: number,
        userId: string
    ): Promise<boolean> {
        const whereClause: any = {
            project_id: projectId,
            team_member_id: teamMemberId
        };

        // Include userId filter for security
        if (userId) {
            whereClause.userId = userId;
        }

        const affectedCount = await this.projectPermissionModel.destroy({
            where: whereClause
        });
        return affectedCount > 0;
    }
}
