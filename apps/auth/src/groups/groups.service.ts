import {
    CreateGroupDto,
    UpdateGroupDto
} from 'apps/auth/src/groups/dto/group.dto';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Group } from './models/group.model';
import { Member } from '../members/models/member.model';
import { Role } from '../roles/models/role.model';
import { RpcException } from '@nestjs/microservices';

@Injectable()
export class GroupsService {
    constructor(
        @InjectModel(Group)
        private readonly groupModel: typeof Group,
        @InjectModel(Member)
        private readonly memberModel: typeof Member,
        @InjectModel(Role)
        private readonly roleModel: typeof Role
    ) {}

    async createGroup(
        createGroupDto: CreateGroupDto,
        userId: string
    ): Promise<Group> {
        console.log('createGroupDto:', createGroupDto);
        console.log('userId:', userId);

        if (!userId) {
            throw new Error('User ID is required');
        }
        if (!createGroupDto) {
            throw new Error('Group data is required');
        }

        const {
            name,
            projectId,
            description,
            isActive,
            teamRoleIds,
            memberIds
        } = createGroupDto;

        // Validate required fields
        if (!name) {
            throw new Error('Group name is required');
        }

        if (!teamRoleIds || teamRoleIds.length === 0) {
            throw new Error('At least one team role ID is required');
        }

        // Check if group already exists for this user
        const existingGroup = await this.groupModel.findOne({
            where: { name, userId }
        });
        if (existingGroup) {
            throw new Error('Group already exists');
        }

        // ✅ Validate teamRoleIds
        if (teamRoleIds?.length) {
            console.log('Validating team role IDs:', teamRoleIds);
            const existingRoles = await this.roleModel.findAll({
                where: { id: teamRoleIds },
                attributes: ['id']
            });

            const foundRoleIds = existingRoles.map((r) => r.id);
            const missingRoleIds = teamRoleIds.filter(
                (id) => !foundRoleIds.includes(id)
            );

            if (missingRoleIds.length > 0) {
                throw new Error(
                    `Some team roles not found: ${missingRoleIds.join(', ')}`
                );
            }

            console.log('All team role IDs validated successfully');
        }

        if (memberIds?.length) {
            console.log('Validating member IDs:', memberIds);

            const existingMembers = await this.memberModel.findAll({
                where: { id: memberIds },
                attributes: ['id', 'roleId'],
                raw: true
            });

            const foundIds = existingMembers.map((m: any) => m.id);
            const missingIds = memberIds.filter((id) => !foundIds.includes(id));

            if (missingIds.length > 0) {
                throw new Error(
                    `Some members not found: ${missingIds.join(', ')}`
                );
            }

            const invalidMembers = existingMembers.filter(
                (m: any) => !teamRoleIds.includes(m.roleId)
            );

            if (invalidMembers.length > 0) {
                const invalidMemberIds = invalidMembers
                    .map((m: any) => m.id)
                    .join(', ');
                const invalidMemberRoles = invalidMembers
                    .map((m: any) => m.roleId)
                    .join(', ');
                throw new Error(
                    `Some members do not belong to the selected team roles. Member IDs: ${invalidMemberIds}, Their roleIds: ${invalidMemberRoles}, Expected teamRoleIds: ${teamRoleIds.join(', ')}`
                );
            }

            console.log('All member IDs validated successfully');
        }

        // ✅ Ensure DB connection
        if (!this.groupModel.sequelize) {
            throw new Error('Database connection not available');
        }

        const transaction = await this.groupModel.sequelize.transaction();
        try {
            // ✅ Create group
            const group = await this.groupModel.create(
                {
                    name,
                    description,
                    isActive: isActive ?? true,
                    teamRoleIds,
                    projectId,
                    userId,
                    memberIds: memberIds ?? []
                },
                { transaction }
            );

            console.log(
                'Group created with ID:',
                group.id,
                'teamRoleIds:',
                group.teamRoleIds,
                'and memberIds:',
                group.memberIds
            );

            // ✅ Optional: sync members with junction table
            if (memberIds?.length) {
                const existingMembers = await this.memberModel.findAll({
                    where: { id: memberIds },
                    transaction
                });
                await group.$set('members', existingMembers, { transaction });
            }

            await transaction.commit();
            console.log('Transaction committed');
            return group;
        } catch (error) {
            console.error('Error creating group:', error);
            await transaction.rollback();
            throw new Error(
                error?.message ||
                    'Failed to create group. Please try again later.'
            );
        }
    }

    async findGroupById(id: string, userId: string): Promise<Group> {
        console.log('Finding group by ID:', id, 'for user:', userId); // Debug log

        const group = await this.groupModel.findOne({
            where: { id, userId }
        });

        if (!group) {
            throw new Error('Group not found');
        }

        console.log('Found group:', group.toJSON()); // Debug log
        return group;
    }

    async findAllGroups(userId: string): Promise<Group[]> {
        if (!userId) {
            throw new Error('User ID is required');
        }

        const groups = await this.groupModel.findAll({
            where: { userId }
        });

        console.log('Found groups:', groups.length); // Debug log
        return groups;
    }

    async updateGroup(
        id: string,
        userId: string,
        updateGroupDto: UpdateGroupDto
    ): Promise<Group> {
        if (!userId) {
            throw new Error('User ID is required');
        }

        const group = await this.groupModel.findOne({ where: { id, userId } });
        if (!group) {
            throw new Error('Group not found');
        }

        const { name, memberIds, ...groupData } = updateGroupDto;

        // Handle name update and check for existing group with same name
        if (name !== undefined && name !== group.name) {
            const existingGroup = await this.groupModel.findOne({
                where: { name, userId }
            });
            if (existingGroup && existingGroup.id !== group.id) {
                throw new Error('Group with the same name already exists');
            }
        }

        // Validate memberIds if provided
        if (memberIds !== undefined && memberIds.length > 0) {
            console.log('Validating member IDs for update:', memberIds); // Debug log

            const existingMembers = await this.memberModel.findAll({
                where: { id: memberIds },
                attributes: ['id']
            });

            const foundIds = existingMembers.map((m) => m.id);
            const missingIds = memberIds.filter((id) => !foundIds.includes(id));

            if (missingIds.length > 0) {
                throw new Error(
                    `Some members not found: ${missingIds.join(', ')}`
                );
            }
        }

        // Check if sequelize exists before calling transaction
        if (!this.groupModel.sequelize) {
            throw new Error('Database connection not available');
        }
        const transaction = await this.groupModel.sequelize.transaction();

        try {
            // Update group attributes including memberIds
            const updateData: any = { name, ...groupData };
            if (memberIds !== undefined) {
                updateData.memberIds = memberIds;
            }

            await group.update(updateData, { transaction });

            // Optionally sync with the junction table if you want to maintain both approaches
            if (memberIds !== undefined) {
                if (memberIds.length === 0) {
                    await group.$set('members', [], { transaction });
                } else {
                    const existingMembers = await this.memberModel.findAll({
                        where: { id: memberIds },
                        transaction
                    });
                    await group.$set('members', existingMembers, {
                        transaction
                    });
                }
            }

            await transaction.commit();
            console.log('Group updated successfully'); // Debug log

            return this.findGroupById(group.id, userId);
        } catch (error) {
            console.error('Error updating group:', error); // Debug log
            await transaction.rollback();
            throw error;
        }
    }

    async deleteGroup(
        id: string,
        userId: string
    ): Promise<{ success: boolean; message: string; wasDeleted: boolean }> {
        if (!userId) {
            throw new Error('User ID is required');
        }
        const group = await this.groupModel.findOne({ where: { id, userId } });
        if (!group) {
            return {
                success: false,
                message: 'Group not found',
                wasDeleted: false
            };
        }
        await group.destroy();
        return {
            success: true,
            message: 'Group deleted successfully',
            wasDeleted: true
        };
    }

    // Helper method to get members details for a group
    async getGroupWithMembersDetails(
        id: string,
        userId: string
    ): Promise<Group & { membersDetails?: Member[] }> {
        const group = await this.groupModel.findOne({
            where: { id, userId }
        });

        if (!group) {
            throw new Error('Group not found');
        }

        let membersDetails: Member[] = [];
        if (group.memberIds && group.memberIds.length > 0) {
            membersDetails = await this.memberModel.findAll({
                where: { id: group.memberIds }
            });
        }

        const result = group.toJSON() as Group & { membersDetails?: Member[] };
        result.membersDetails = membersDetails;

        return result;
    }
}
