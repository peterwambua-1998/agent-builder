// apps/api-gateway/src/logs/centralized-logger.service.ts
import { Injectable, OnModuleInit } from '@nestjs/common';
import { LoggerService } from './logs.service';
import { LogsGateway } from './logs.gateway';

@Injectable()
export class CentralizedLoggerService implements OnModuleInit {
  constructor(
    private readonly loggerService: LoggerService,
    private readonly logsGateway: LogsGateway,
  ) {}

  async onModuleInit() {
    console.log('[CentralizedLogger] Centralized logging service initialized');
  }

  async receiveLog(logEntry: any) {
    try {
      // Save to database
      await this.loggerService.log(
        logEntry.level,
        logEntry.message,
        logEntry.context,
        logEntry.metadata,
      );

      // Broadcast to WebSocket clients
      this.logsGateway.emitNewLog(logEntry);
    } catch (error) {
      console.error('[CentralizedLogger] Failed to process log:', error);
    }
  }
}