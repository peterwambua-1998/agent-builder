import {
    WebSocketGateway,
    WebSocketServer,
    SubscribeMessage,
    type OnGatewayInit,
    type OnGatewayConnection,
    type OnGatewayDisconnect
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import { Injectable } from '@nestjs/common';
import { NotificationsService } from './notifications.service';

@WebSocketGateway({
    cors: {
        origin: process.env.CORS_ORIGIN || '*',
        credentials: true
    }
})
@Injectable()
export class NotificationsGateway
    implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
    @WebSocketServer()
    server: Server;

    private userSockets: Map<string, Set<string>> = new Map();

    constructor(private readonly notificationsService: NotificationsService) {}

    afterInit(server: Server) {
        console.log('[v0] WebSocket Gateway initialized');
    }

    handleConnection(client: Socket) {
        const userId = client.handshake.query.userId as string;
        if (userId) {
            if (!this.userSockets.has(userId)) {
                this.userSockets.set(userId, new Set());
            }
            const sockets = this.userSockets.get(userId);
            if (sockets) {
                sockets.add(client.id);
            }
            console.log(
                `[v0] Client connected: ${client.id} for user: ${userId}`
            );
        }
    }

    handleDisconnect(client: Socket) {
        const userId = client.handshake.query.userId as string;
        if (userId) {
            const sockets = this.userSockets.get(userId);
            if (sockets) {
                sockets.delete(client.id);
                if (sockets.size === 0) {
                    this.userSockets.delete(userId);
                }
                console.log(
                    `[v0] Client disconnected: ${client.id} for user: ${userId}`
                );
            }
        }
    }

    @SubscribeMessage('getUnreadCount')
    async handleGetUnreadCount(
        client: Socket,
        data: { userId: string; projectId?: string }
    ) {
        const count = await this.notificationsService.getUnreadCount(
            data.userId,
            data.projectId
        );
        client.emit('unreadCount', { count, projectId: data.projectId });
    }

    @SubscribeMessage('markAsRead')
    async handleMarkAsRead(
        client: Socket,
        data: { notificationId: string; userId: string }
    ) {
        await this.notificationsService.markAsRead(
            data.notificationId,
            data.userId
        );
        client.emit('notificationRead', {
            notificationId: data.notificationId
        });
    }

    @SubscribeMessage('markAllAsRead')
    async handleMarkAllAsRead(
        client: Socket,
        data: { userId: string; projectId?: string }
    ) {
        const count = await this.notificationsService.markAllAsRead(
            data.userId,
            data.projectId
        );
        client.emit('allNotificationsRead', { count });
    }

    // Method to send notification to user
    sendNotificationToUser(userId: string, notification: any) {
        const userSocketIds = this.userSockets.get(userId);
        if (userSocketIds && userSocketIds.size > 0) {
            userSocketIds.forEach((socketId) => {
                this.server.to(socketId).emit('notification', notification);
            });
            console.log(`[v0] Notification sent to user ${userId}`);
        }
    }

    // Broadcast to all users in a project
    broadcastToProject(projectId: string, notification: any) {
        this.server.emit(`project:${projectId}:notification`, notification);
    }
}
