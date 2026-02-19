import {
    WebSocketGateway,
    WebSocketServer,
    SubscribeMessage,
    OnGatewayInit,
    OnGatewayConnection,
    OnGatewayDisconnect,
    ConnectedSocket,
    MessageBody
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger, Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { JwtAuthService } from '../../auth/jwt-auth.service';
import { InjectModel } from '@nestjs/sequelize';
import { SLATracker } from '../models/sla-tracker.model';

interface SLAUpdatePayload {
    trackerId: string;
    ticketId: string;
    slaType: 'first_response' | 'resolution';
    percentage: number;
    status: 'pending' | 'met' | 'breached';
    timestamp: Date;
}

interface SLABreachAlert {
    trackerId: string;
    ticketId: string;
    slaType: 'first_response' | 'resolution';
    timestamp: Date;
}

interface SLAEscalationAlert {
    trackerId: string;
    ticketId: string;
    escalationType: 'first_response' | 'resolution';
    timestamp: Date;
}

/**
 * SLA WebSocket Gateway
 * Provides real-time SLA updates via Socket.IO
 *
 * Namespaces:
 * - /sla
 *
 * Rooms:
 * - project:{projectId} - broadcasts to all agents in project
 * - ticket:{ticketId} - broadcasts to users viewing specific ticket
 *
 * Events (server → client):
 * - slaUpdate: Percentage/status update
 * - breachAlert: SLA breached alert
 * - escalationAlert: Escalation triggered alert
 * - thresholdAlert: 75%/90%/100% threshold reached
 *
 * Events (client → server):
 * - subscribe:project - Join project room
 * - subscribe:ticket - Join ticket room
 * - unsubscribe:project - Leave project room
 * - unsubscribe:ticket - Leave ticket room
 */
@WebSocketGateway({
    namespace: '/sla',
    cors: {
        origin: '*',
        methods: ['GET', 'POST']
    }
})
@Injectable()
export class SLAGateway
    implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
    @WebSocketServer() server: Server;

    private readonly logger = new Logger(SLAGateway.name);

    constructor(
        @InjectModel(SLATracker) private slaTrackerModel: typeof SLATracker,
        private jwtAuthService: JwtAuthService
    ) {}

    afterInit() {
        this.logger.log('SLA Gateway initialized');
    }

    async handleConnection(client: Socket) {
        try {
            const token = client.handshake.auth?.token;
            if (!token) {
                this.logger.warn(
                    `Client ${client.id} disconnected: No token provided`
                );
                client.disconnect();
                return;
            }

            // Verify token and extract user info
            const user = await this.jwtAuthService.validateToken(token);
            if (!user) {
                this.logger.warn(
                    `Client ${client.id} disconnected: Invalid token`
                );
                client.disconnect();
                return;
            }

            // Store user info in client data
            client.data = {
                userId: user.id,
                projectId: user.projectId,
                role: user.role
            };

            // Auto-join project room if projectId exists
            if (user.projectId) {
                client.join(`project:${user.projectId}`);
            }

            this.logger.log(
                `Client ${client.id} connected (user: ${user.id}, project: ${user.projectId || 'N/A'})`
            );
        } catch (error) {
            this.logger.error('Connection error:', error);
            client.disconnect();
        }
    }

    handleDisconnect(client: Socket) {
        this.logger.log(`Client ${client.id} disconnected`);
    }

    // ===== Client Events =====

    /**
     * Subscribe to project SLA updates
     * Event: subscribe:project
     */
    @SubscribeMessage('subscribe:project')
    handleSubscribeProject(
        @ConnectedSocket() client: Socket,
        @MessageBody() data: { projectId: string }
    ) {
        // Verify user is part of this project
        if (client.data.projectId !== data.projectId) {
            return { success: false, error: 'Unauthorized' };
        }

        client.join(`project:${data.projectId}`);
        this.logger.debug(
            `Client ${client.id} subscribed to project:${data.projectId}`
        );

        return { success: true };
    }

    /**
     * Subscribe to ticket SLA updates
     * Event: subscribe:ticket
     */
    @SubscribeMessage('subscribe:ticket')
    async handleSubscribeTicket(
        @ConnectedSocket() client: Socket,
        @MessageBody() data: { ticketId: string }
    ) {
        try {
            // Verify user has access to this ticket
            // (Should check ticket.projectId against user.projectId)

            client.join(`ticket:${data.ticketId}`);
            this.logger.debug(
                `Client ${client.id} subscribed to ticket:${data.ticketId}`
            );

            // Send current SLA status
            const tracker = await this.slaTrackerModel.findOne({
                where: { ticketId: data.ticketId }
            });

            if (tracker) {
                client.emit('slaStatus', {
                    trackerId: tracker.id,
                    ticketId: tracker.ticketId,
                    firstResponseStatus: tracker.firstResponseStatus,
                    resolutionStatus: tracker.resolutionStatus,
                    firstResponsePercentage: this.calculatePercentage(
                        tracker.createdAt,
                        tracker.firstResponseDueAt,
                        tracker.isPaused
                    ),
                    resolutionPercentage: this.calculatePercentage(
                        tracker.createdAt,
                        tracker.resolutionDueAt,
                        tracker.isPaused
                    )
                });
            }

            return { success: true };
        } catch (error) {
            this.logger.error('Error subscribing to ticket:', error);
            return { success: false, error: 'Failed to subscribe' };
        }
    }

    /**
     * Unsubscribe from project SLA updates
     * Event: unsubscribe:project
     */
    @SubscribeMessage('unsubscribe:project')
    handleUnsubscribeProject(
        @ConnectedSocket() client: Socket,
        @MessageBody() data: { projectId: string }
    ) {
        client.leave(`project:${data.projectId}`);
        this.logger.debug(
            `Client ${client.id} unsubscribed from project:${data.projectId}`
        );
        return { success: true };
    }

    /**
     * Unsubscribe from ticket SLA updates
     * Event: unsubscribe:ticket
     */
    @SubscribeMessage('unsubscribe:ticket')
    handleUnsubscribeTicket(
        @ConnectedSocket() client: Socket,
        @MessageBody() data: { ticketId: string }
    ) {
        client.leave(`ticket:${data.ticketId}`);
        this.logger.debug(
            `Client ${client.id} unsubscribed from ticket:${data.ticketId}`
        );
        return { success: true };
    }

    // ===== Event Listeners (from EventEmitter2) =====

    /**
     * Broadcast SLA percentage updates
     * Listens to: sla.updated event
     */
    @OnEvent('sla.updated')
    handleSLAUpdate(payload: SLAUpdatePayload) {
        // Broadcast to project room
        this.server
            .to(`project:${payload.ticketId}`)
            .emit('slaUpdate', payload);

        // Broadcast to ticket room
        this.server.to(`ticket:${payload.ticketId}`).emit('slaUpdate', payload);
    }

    /**
     * Broadcast SLA breach alerts
     * Listens to: sla.breached event
     */
    @OnEvent('sla.breached')
    handleSLABreach(payload: SLABreachAlert) {
        // Broadcast to project room
        this.server
            .to(`project:${payload.ticketId}`)
            .emit('breachAlert', payload);

        // Broadcast to ticket room
        this.server
            .to(`ticket:${payload.ticketId}`)
            .emit('breachAlert', payload);

        this.logger.warn(
            `Broadcasting SLA breach for ticket ${payload.ticketId}`
        );
    }

    /**
     * Broadcast SLA escalation alerts
     * Listens to: sla.escalated event
     */
    @OnEvent('sla.escalated')
    handleSLAEscalation(payload: SLAEscalationAlert) {
        // Broadcast to project room
        this.server
            .to(`project:${payload.ticketId}`)
            .emit('escalationAlert', payload);

        // Broadcast to ticket room
        this.server
            .to(`ticket:${payload.ticketId}`)
            .emit('escalationAlert', payload);

        this.logger.warn(
            `Broadcasting SLA escalation for ticket ${payload.ticketId}`
        );
    }

    /**
     * Broadcast SLA threshold alerts
     * Listens to: sla.thresholdAlert event
     */
    @OnEvent('sla.thresholdAlert')
    handleSLAThresholdAlert(payload: any) {
        // Broadcast to project room
        this.server
            .to(`project:${payload.ticketId}`)
            .emit('thresholdAlert', payload);

        // Broadcast to ticket room
        this.server
            .to(`ticket:${payload.ticketId}`)
            .emit('thresholdAlert', payload);

        this.logger.debug(
            `Broadcasting SLA threshold alert (${payload.threshold}%) for ticket ${payload.ticketId}`
        );
    }

    // ===== Helper Methods =====

    /**
     * Calculate percentage of SLA time used
     */
    private calculatePercentage(
        startedAt: Date,
        dueAt: Date,
        isPaused: boolean
    ): number {
        if (isPaused) {
            return 0; // Or return last known percentage
        }

        const now = new Date();
        const totalMs =
            new Date(dueAt).getTime() - new Date(startedAt).getTime();
        const usedMs = now.getTime() - new Date(startedAt).getTime();

        const percentage = (usedMs / totalMs) * 100;
        return Math.min(Math.max(0, percentage), 100);
    }
}
