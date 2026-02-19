import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
    WebSocketGateway,
    WebSocketServer,
    SubscribeMessage,
    OnGatewayConnection,
    OnGatewayDisconnect
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@Injectable()
@WebSocketGateway({
    namespace: '/sip-signaling',
    cors: {
        origin: '*',
        credentials: true
    }
})
export class SipGatewayService
    implements OnGatewayConnection, OnGatewayDisconnect
{
    private readonly logger = new Logger(SipGatewayService.name);
    private sipConnections = new Map();    @WebSocketServer()
    server: Server;

    constructor(private configService: ConfigService) {}

    /**
     * Get SIP configuration for frontend SIP.js initialization
     */
// sip-gateway.service.ts - FIXED VERSION

getSipConfig() {
  // Use the Asterisk server IP for testing
  const sipHost = this.configService.get('SIP_HOST') || 'asterisk.kodensolutions.com';
  const sipDomain = this.configService.get('SIP_DOMAIN') || 'asterisk.kodensolutions.com';

  return {
    // SIP URI for registration
    uri: this.configService.get('SIP_URI') || `sip:koden@${sipDomain}`,

    // Transport options (WebSocket)
    transportOptions: {
      server: this.configService.get('SIP_WS') || `wss://${sipHost}:8089/ws`,
      maxReconnectionAttempts: 5,
      reconnectionTimeout: 4, // seconds between retries
      connectionTimeout: 10,   // seconds before giving up
      
      // ✅ ADD THESE - Critical for preventing 32s timeout
      keepAliveInterval: 20,   // Send keep-alive every 20 seconds (must be < 32s)
      keepAliveDebounce: 10,   // Debounce period for keep-alive
    },

    // SIP authentication credentials
    authorizationUsername: this.configService.get('SIP_USERNAME') || 'koden',
    authorizationPassword: this.configService.get('SIP_PASSWORD') || 'koden$321',

    // WebRTC peer connection options
    sessionDescriptionHandlerFactoryOptions: {
      peerConnectionOptions: {
        rtcConfiguration: {
          iceServers: [
            // Public STUN servers
            { urls: ['stun:stun.l.google.com:19302'] },
            { urls: ['stun:stun1.l.google.com:19302'] },

            // TURN server for NAT traversal
            {
              urls: [
                `turn:${sipHost}:3478?transport=udp`,
                `turn:${sipHost}:3478?transport=tcp`
              ],
              username: this.configService.get('TURN_USERNAME') || 'dmk',
              credential: this.configService.get('TURN_CRED') || 'nedoK^522o#'
            }
          ],
          iceCandidatePoolSize: 10,
          bundlePolicy: 'max-bundle',
          rtcpMuxPolicy: 'require'
        }
      },
      constraints: {
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        video: false
      }
    },

    // Contact parameters
    contactParams: { transport: 'ws' },

    // User agent string
    userAgentString: 'CallCenter/1.0.0',

    // WS-specific fix for some browsers
    hackWssInTransport: false,

    // Logging options
    logBuiltinEnabled: true,
    logLevel: 'debug'
  };
}




    /**
     * Handle client connection
     */
    handleConnection(client: Socket) {
        this.logger.log(`Client connected: ${client.id}`);

        // Extract user info from connection (you should implement proper auth)
        const userId = client.handshake.query.userId as string;

        if (userId) {
            this.registerConnection(userId, client.id, {
                connectedAt: new Date(),
                clientAddress: client.handshake.address
            });
        }
    }

    /**
     * Handle client disconnection
     */
    handleDisconnect(client: Socket) {
        this.logger.log(`Client disconnected: ${client.id}`);
        this.unregisterConnection(client.id);
    }

    /**
     * Handle incoming call notification from Asterisk
     */
    @SubscribeMessage('incoming-call')
    handleIncomingCall(client: Socket, payload: any) {
        this.logger.log(`Incoming call for client ${client.id}:`, payload);

        // Broadcast to specific user or all connected clients
        if (payload.userId) {
            const userConnections = this.getUserConnections(payload.userId);
            userConnections.forEach((conn) => {
                this.server.to(conn.sessionId).emit('incoming-call', {
                    callId: payload.callId,
                    callerId: payload.from,
                    callerName: payload.fromName || payload.from
                });
            });
        }
    }

    /**
     * Handle call state updates
     */
    @SubscribeMessage('call-state-update')
    handleCallStateUpdate(client: Socket, payload: any) {
        this.logger.log(`Call state update from ${client.id}:`, payload);

        const connection = this.sipConnections.get(client.id);
        if (connection) {
            this.updateConnectionStatus(client.id, payload.state);
        }
    }

    /**
     * Notify user about incoming call (can be called from REST endpoint)
     */
    notifyIncomingCall(
        userId: string,
        callData: {
            callId: string;
            from: string;
            fromName?: string;
            toNumber: string;
        }
    ) {
        const userConnections = this.getUserConnections(userId);

        if (userConnections.length === 0) {
            this.logger.warn(`No active connections for user ${userId}`);
            return false;
        }

        userConnections.forEach((conn) => {
            this.server.to(conn.sessionId).emit('incoming-call', {
                callId: callData.callId,
                callerId: callData.from,
                callerName: callData.fromName || callData.from,
                toNumber: callData.toNumber
            });
        });

        return true;
    }

    /**
     * Register a user agent connection
     */
    registerConnection(userId: string, sessionId: string, metadata: any) {
        this.sipConnections.set(sessionId, {
            userId,
            sessionId,
            connectedAt: new Date(),
            metadata,
            status: 'registered'
        });
        this.logger.log(`SIP connection registered for user ${userId}`);
    }

    /**
     * Unregister a user agent connection
     */
    unregisterConnection(sessionId: string) {
        const connection = this.sipConnections.get(sessionId);
        if (connection) {
            this.logger.log(
                `SIP connection unregistered for user ${connection.userId}`
            );
        }
        this.sipConnections.delete(sessionId);
    }

    /**
     * Get active connections for a user
     */
    getUserConnections(userId: string) {
        return Array.from(this.sipConnections.values()).filter(
            (conn) => conn.userId === userId
        );
    }

    /**
     * Get all active connections
     */
    getAllConnections() {
        return Array.from(this.sipConnections.values());
    }

    /**
     * Update connection status
     */
    updateConnectionStatus(sessionId: string, status: string) {
        const connection = this.sipConnections.get(sessionId);
        if (connection) {
            connection.status = status;
            connection.lastUpdate = new Date();
            this.sipConnections.set(sessionId, connection);
        }
    }

    /**
     * Check if user has active connections
     */
    isUserOnline(userId: string): boolean {
        return this.getUserConnections(userId).length > 0;
    }

    /**
     * Get connection stats
     */
    getConnectionStats() {
        const connections = Array.from(this.sipConnections.values());

        return {
            totalConnections: connections.length,
            uniqueUsers: new Set(connections.map((c) => c.userId)).size,
            statusBreakdown: connections.reduce(
                (acc, conn) => {
                    acc[conn.status] = (acc[conn.status] || 0) + 1;
                    return acc;
                },
                {} as Record<string, number>
            )
        };
    }
}
