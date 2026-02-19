import { Injectable } from '@nestjs/common';
import type { ClientProxy } from '@nestjs/microservices';

@Injectable()
export class UsersPermissionsEventHandler {
    constructor(private readonly notificationsClient: ClientProxy) {}

    async handleTaskAssigned(payload: {
        userId: string;
        projectId: string;
        taskId: string;
        assignerName: string;
        taskName: string;
    }) {
        this.notificationsClient.emit(
            'notifications.createTaskAssignment',
            payload
        );
    }

    async handlePermissionChanged(payload: {
        userId: string;
        projectId: string;
        newPermission: string;
    }) {
        this.notificationsClient.emit(
            'notifications.createPermissionChange',
            payload
        );
    }
}
