import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';

@WebSocketGateway({
  cors: {
    origin: '*',
  },
  namespace: 'payments',
})
export class PaymentsWebSocketGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(PaymentsWebSocketGateway.name);

  handleConnection(client: Socket) {
    this.logger.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('joinPaymentRoom')
  handleJoinPaymentRoom(
    @MessageBody() data: { paymentId: string },
    @ConnectedSocket() client: Socket,
  ) {
    const { paymentId } = data;
    if (paymentId) {
      client.join(`payment_${paymentId}`);
      this.logger.log(`Client ${client.id} joined room payment_${paymentId}`);
      return { event: 'joinedPaymentRoom', data: { paymentId } };
    }
  }

  @OnEvent('payment.status.update')
  handlePaymentStatusUpdate(payload: { paymentId: string; status: string; data?: any }) {
    this.logger.log(`Emitting payment status update for ${payload.paymentId}: ${payload.status}`);
    this.server.to(`payment_${payload.paymentId}`).emit('paymentStatus', payload);
  }
}
