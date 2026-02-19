import {
  WebSocketGateway,
  SubscribeMessage,
  OnGatewayInit,
  OnGatewayConnection,
  OnGatewayDisconnect,
  WebSocketServer,
} from "@nestjs/websockets";
import { ConfigService } from "@nestjs/config";
import { LoggerService } from "./logs.service";
import type { Server, Socket } from "socket.io";

interface LogRequest {
  limit: number;
  level?: string;
  context?: string;
}

@WebSocketGateway({
  cors: {
    origin: ['http://localhost:5173', 'http://localhost:3000'], // Your frontend URLs
    methods: ['GET', 'POST'],
    credentials: true,
  },
  namespace: '/', // Important: specify the namespace
  transports: ['websocket', 'polling'], // Support both transports
})
export class LogsGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  private connectedClients = new Set<string>();

  constructor(
    private readonly loggerService: LoggerService,
    private readonly configService: ConfigService,
  ) {}

  afterInit(server: Server) {
    this.server = server;
    console.log("[LogsGateway] WebSocket gateway initialized");
    console.log("[LogsGateway] Socket.IO server is ready on port 8080");
  }

  handleConnection(client: Socket) {
    this.connectedClients.add(client.id);

    console.log(
      `[LogsGateway] Client connected: ${client.id} (Total: ${this.connectedClients.size})`,
    );

    client.emit("connected", {
      message: "Connected to logs stream",
      clientId: client.id,
      timestamp: new Date(),
    });
  }

  handleDisconnect(client: Socket) {
    this.connectedClients.delete(client.id);

    console.log(
      `[LogsGateway] Client disconnected: ${client.id} (Remaining: ${this.connectedClients.size})`,
    );
  }

  @SubscribeMessage("request-logs")
  async handleLogRequest(client: Socket, data: LogRequest) {
    try {
      const logs = await this.loggerService.getLogs(
        data.limit,
        data.level,
        data.context,
      );

      client.emit("logs-history", {
        logs,
        count: logs.length,
        timestamp: new Date(),
      });
    } catch (error) {
      client.emit("error", {
        message: "Failed to fetch logs",
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  }

  @SubscribeMessage("ping")
  handlePing(client: Socket) {
    client.emit("pong", { timestamp: new Date() });
  }

  emitNewLog(logEntry: any) {
    if (!this.server) return;

    this.server.emit("new-log", {
      ...logEntry,
      timestamp: logEntry.timestamp || new Date(),
    });
  }

  broadcastLog(logEntry: any) {
    if (!this.server) return;
    this.server.emit("log-update", logEntry);
  }

  getConnectedClientsCount(): number {
    return this.connectedClients.size;
  }
}