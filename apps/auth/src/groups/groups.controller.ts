import { MessagePattern, Payload, RpcException } from '@nestjs/microservices';
import { GroupsService } from './groups.service';
import {
    CreateGroupDto,
    UpdateGroupDto
} from 'apps/auth/src/groups/dto/group.dto';
import { Controller } from '@nestjs/common';

@Controller()
export class GroupsController {
    constructor(private readonly groupsService: GroupsService) {}

    @MessagePattern('groups.create')
    async create(@Payload() rawPayload: any) {
        console.log('Raw payload received:', rawPayload);

        let payload: any;
        try {
            if (typeof rawPayload === 'string') {
                payload = JSON.parse(rawPayload);
            } else {
                payload = rawPayload;
            }
        } catch (error) {
            console.error('Failed to parse payload:', error);
            throw new RpcException({
                message: 'Invalid JSON payload',
                statusCode: 400
            });
        }

        if (!payload) {
            throw new RpcException({
                message: 'Payload is required',
                statusCode: 400
            });
        }

        if (!payload.userId) {
            throw new RpcException({
                message: 'User ID is required',
                statusCode: 400
            });
        }

        let createGroupDto;
        try {
            if (payload.data) {
                createGroupDto = payload.data;
            } else {
                const { userId, ...groupData } = payload;
                createGroupDto = groupData;
            }

            if (!createGroupDto) {
                throw new RpcException({
                    message: 'Group data is required',
                    statusCode: 400
                });
            }

            console.log('Parsed CreateGroupDto:', createGroupDto);
            return await this.groupsService.createGroup(
                createGroupDto,
                payload.userId
            );
        } catch (error) {
            console.error('Error in groups.create handler:', error);
            throw new RpcException({
                message: error.message || 'Unexpected error creating group',
                statusCode: error.statusCode || 500
            });
        }
    }

    @MessagePattern('groups.findAll')
    findAll(@Payload('userId') userId: string) {
        if (!userId) {
            throw new Error('User ID is required');
        }

        return this.groupsService.findAllGroups(userId);
    }

    @MessagePattern('groups.findOne')
    findOne(@Payload() rawPayload: { id: string; userId: string }) {
        let payload;
        if (typeof rawPayload === 'string') {
            payload = JSON.parse(rawPayload);
        } else {
            payload = rawPayload;
        }

        if (!payload.userId) {
            throw new Error('User ID is required');
        }

        return this.groupsService.findGroupById(payload.id, payload.userId);
    }

    @MessagePattern('groups.update')
    update(
        @Payload()
        rawPayload: {
            id: string;
            userId: string;
            data: UpdateGroupDto;
        }
    ) {
        let payload;
        if (typeof rawPayload === 'string') {
            payload = JSON.parse(rawPayload);
        } else {
            payload = rawPayload;
        }

        if (!payload.userId) {
            throw new Error('User ID is required');
        }

        return this.groupsService.updateGroup(
            payload.id,
            payload.userId,
            payload.data
        );
    }

    @MessagePattern('groups.delete')
    delete(@Payload() rawPayload: { id: string; userId: string }) {
        let payload;
        if (typeof rawPayload === 'string') {
            payload = JSON.parse(rawPayload);
        } else {
            payload = rawPayload;
        }

        if (!payload.userId) {
            throw new Error('User ID is required');
        }

        return this.groupsService.deleteGroup(payload.id, payload.userId);
    }
}
