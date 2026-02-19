import {
    WebSocketGateway,
    WebSocketServer,
    OnGatewayConnection,
    OnGatewayDisconnect
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Injectable } from '@nestjs/common';

@Injectable()
@WebSocketGateway({
    cors: { origin: '*' },
    namespace: '/knowledgeBase'
})
export class JobStatusGateway {
    @WebSocketServer()
    server: Server;

    handleConnection(client: Socket) {
        const userId = client.handshake.query.userId;
        if (userId) client.join(userId);
        console.log(`Connected: ${client.id}, user: ${userId}`);
    }

    handleDisconnect(client: Socket) {
        console.log(`Disconnected: ${client.id}`);
    }

    sendUpdate(userId: string, payload: any) {
        this.server.to(userId).emit('jobUpdate', payload);
    }
}
