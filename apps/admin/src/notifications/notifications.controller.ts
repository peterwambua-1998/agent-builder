import { Controller } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';
import { NotificationsService } from './notifications.service';
import { CreateNotificationDto } from './dto/create-notification.dto';

@Controller()
export class NotificationsController {
    constructor(private readonly notificationsService: NotificationsService) {}

    @MessagePattern('notifications.create')
    async create(data: {
        createNotificationDto: CreateNotificationDto;
        userId: string;
    }) {
        return this.notificationsService.create(data.createNotificationDto);
    }

    @MessagePattern('notifications.findByUserId')
    async findByUserId(data: { userId: string; projectId?: string }) {
        return this.notificationsService.findByUserId(
            data.userId,
            data.projectId
        );
    }

    @MessagePattern('notifications.findUnread')
    async findUnread(data: { userId: string; projectId?: string }) {
        return this.notificationsService.findUnreadByUserId(
            data.userId,
            data.projectId
        );
    }

    @MessagePattern('notifications.findOne')
    async findOne(data: { id: string; userId: string }) {
        return this.notificationsService.findOne(data.id, data.userId);
    }

    @MessagePattern('notifications.markAsRead')
    async markAsRead(data: { id: string; userId: string }) {
        return this.notificationsService.markAsRead(data.id, data.userId);
    }

    @MessagePattern('notifications.markAllAsRead')
    async markAllAsRead(data: { userId: string; projectId?: string }) {
        return this.notificationsService.markAllAsRead(
            data.userId,
            data.projectId
        );
    }

    @MessagePattern('notifications.delete')
    async delete(data: { id: string; userId: string }) {
        return this.notificationsService.delete(data.id, data.userId);
    }

    @MessagePattern('notifications.getUnreadCount')
    async getUnreadCount(data: { userId: string; projectId?: string }) {
        return this.notificationsService.getUnreadCount(
            data.userId,
            data.projectId
        );
    }

    @MessagePattern('notifications.createTaskAssignment')
    async createTaskAssignment(data: {
        userId: string;
        projectId: string;
        taskId: string;
        assignerName: string;
        taskName: string;
    }) {
        return this.notificationsService.createTaskAssignmentNotification(
            data.userId,
            data.projectId,
            data.taskId,
            data.assignerName,
            data.taskName
        );
    }

    @MessagePattern('notifications.createPermissionChange')
    async createPermissionChange(data: {
        userId: string;
        projectId: string;
        newPermission: string;
    }) {
        return this.notificationsService.createPermissionChangeNotification(
            data.userId,
            data.projectId,
            data.newPermission
        );
    }
}
