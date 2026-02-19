import {
    WebSocketGateway,
    WebSocketServer,
    type OnGatewayConnection,
    type OnGatewayDisconnect
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';
import { SipGatewayService } from '../services/sip-gateway.service';
import { CallCenterService } from '../services/call-center.service';

@WebSocketGateway({
    cors: {
        origin: '*',
        methods: ['GET', 'POST']
    }
})
export class CallCenterGateway
    implements OnGatewayConnection, OnGatewayDisconnect
{
    @WebSocketServer()
    server: Server;

    private readonly logger = new Logger(CallCenterGateway.name);
    private userSessions = new Map();

    constructor(
        private sipGatewayService: SipGatewayService,
        private callCenterService: CallCenterService
    ) {}

    handleConnection(client: Socket) {
        const userId = client.handshake.query.userId as string;
        const sessionId = client.id;

        this.userSessions.set(sessionId, {
            userId,
            socketId: client.id,
            connectedAt: new Date()
        });

        this.sipGatewayService.registerConnection(userId, sessionId, {
            socketId: client.id
        });

        this.logger.log(`Client connected: ${userId} (${sessionId})`);
        client.emit('connection_established', { sessionId, userId });
    }

    handleDisconnect(client: Socket) {
        const sessionId = client.id;
        this.userSessions.delete(sessionId);
        this.sipGatewayService.unregisterConnection(sessionId);
        this.logger.log(`Client disconnected: ${sessionId}`);
    }

    handleIncomingCall(
        client: Socket,
        data: { callerId: string; callerName: string; callId: string }
    ) {
        const userId = this.userSessions.get(client.id)?.userId;
        if (userId) {
            this.server.to(client.id).emit('incoming_call', {
                callId: data.callId,
                callerId: data.callerId,
                callerName: data.callerName,
                timestamp: new Date()
            });
            this.logger.log(`Incoming call for ${userId}: ${data.callerId}`);
        }
    }

    async handleCallAnswer(client: Socket, data: { callId: string }) {
        const userId = this.userSessions.get(client.id)?.userId;
        if (userId) {
            this.server.emit('call_answered', {
                callId: data.callId,
                userId,
                timestamp: new Date()
            });
            this.logger.log(`Call answered by ${userId}: ${data.callId}`);
        }
    }

    async handleCallEnd(
        client: Socket,
        data: { callId: string; duration: number; notes?: string }
    ) {
        const userId = this.userSessions.get(client.id)?.userId;
        if (userId) {
            try {
                // Save call log to database
                await this.callCenterService.logCall({
                    callId: data.callId,
                    userId,
                    duration: data.duration,
                    notes: data.notes,
                    status: 'completed'
                });

                this.server.emit('call_ended', {
                    callId: data.callId,
                    userId,
                    duration: data.duration,
                    timestamp: new Date()
                });

                this.logger.log(`Call ended by ${userId}: ${data.callId}`);
            } catch (error) {
                this.logger.error(`Error logging call: ${error.message}`);
            }
        }
    }

    handleAgentStatus(
        client: Socket,
        data: { status: 'available' | 'busy' | 'offline' }
    ) {
        const userId = this.userSessions.get(client.id)?.userId;
        if (userId) {
            this.sipGatewayService.updateConnectionStatus(
                client.id,
                data.status
            );
            this.server.emit('agent_status_changed', {
                userId,
                status: data.status,
                timestamp: new Date()
            });
            this.logger.log(`Agent ${userId} status changed to ${data.status}`);
        }
    }

    broadcastCallStatus(callId: string, status: string, data: any) {
        this.server.emit('call_status_update', {
            callId,
            status,
            data,
            timestamp: new Date()
        });
    }

    broadcastAgentAvailability(userId: string, available: boolean) {
        this.server.emit('agent_availability', {
            userId,
            available,
            timestamp: new Date()
        });
    }
}
