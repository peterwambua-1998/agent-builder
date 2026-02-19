import { Injectable } from '@nestjs/common';
import { Notification, NotificationType } from './entities/notification.entity';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class NotificationsService {
    constructor(
        @InjectModel(Notification)
        private readonly notificationModel: typeof Notification
    ) {}

    async create(
        createNotificationDto: CreateNotificationDto
    ): Promise<Notification> {
        return this.notificationModel.create(createNotificationDto as any);
    }

    async findByUserId(
        userId: string,
        projectId?: string
    ): Promise<Notification[]> {
        const where: any = { userId };
        if (projectId) {
            where.projectId = projectId;
        }
        return this.notificationModel.findAll({
            where,
            order: [['createdAt', 'DESC']]
        });
    }

    async findUnreadByUserId(
        userId: string,
        projectId?: string
    ): Promise<Notification[]> {
        const where: any = { userId, isRead: false };
        if (projectId) {
            where.projectId = projectId;
        }
        return this.notificationModel.findAll({
            where,
            order: [['createdAt', 'DESC']]
        });
    }

    async findOne(id: string, userId: string): Promise<Notification | null> {
        return this.notificationModel.findOne({
            where: { id, userId }
        });
    }

    async markAsRead(id: string, userId: string): Promise<Notification | null> {
        const notification = await this.findOne(id, userId);
        if (notification) {
            return notification.update({
                isRead: true,
                readAt: new Date()
            });
        }
        return null;
    }

    async markAllAsRead(userId: string, projectId?: string): Promise<number> {
        const where: any = { userId, isRead: false };
        if (projectId) {
            where.projectId = projectId;
        }
        const [count] = await this.notificationModel.update(
            { isRead: true, readAt: new Date() },
            { where }
        );
        return count;
    }

    async delete(id: string, userId: string): Promise<number> {
        return this.notificationModel.destroy({
            where: { id, userId }
        });
    }

    async deleteMany(userId: string, projectId?: string): Promise<number> {
        const where: any = { userId };
        if (projectId) {
            where.projectId = projectId;
        }
        return this.notificationModel.destroy({ where });
    }

    async getUnreadCount(userId: string, projectId?: string): Promise<number> {
        const where: any = { userId, isRead: false };
        if (projectId) {
            where.projectId = projectId;
        }
        return this.notificationModel.count({ where });
    }

    async createTaskAssignmentNotification(
        userId: string,
        projectId: string,
        taskId: string,
        assignerName: string,
        taskName: string
    ): Promise<Notification> {
        return this.create({
            userId,
            projectId,
            type: NotificationType.TASK_ASSIGNED,
            title: 'Task Assigned',
            message: `${assignerName} assigned you to task: ${taskName}`,
            relatedEntityId: taskId,
            actionUrl: `/projects/${projectId}/tasks/${taskId}`,
            metadata: {
                taskId,
                assignerName,
                taskName
            }
        });
    }

    async createPermissionChangeNotification(
        userId: string,
        projectId: string,
        newPermission: string
    ): Promise<Notification> {
        return this.create({
            userId,
            projectId,
            type: NotificationType.PERMISSION_CHANGED,
            title: 'Permission Updated',
            message: `Your permission in this project has been updated to: ${newPermission}`,
            actionUrl: `/projects/${projectId}/settings/members`,
            metadata: {
                newPermission
            }
        });
    }
}
