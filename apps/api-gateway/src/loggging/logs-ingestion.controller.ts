// apps/api-gateway/src/logs/logs-ingestion.controller.ts
import { Controller, Post, Body } from '@nestjs/common';
import { LoggerService } from './logs.service';
import { LogsGateway } from './logs.gateway';

@Controller('api/logs')
export class LogsIngestionController {
  constructor(
    private readonly loggerService: LoggerService,
    private readonly logsGateway: LogsGateway,
  ) {}

  @Post('ingest')
  async ingestLog(@Body() logEntry: any) {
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

      return { success: true };
    } catch (error) {
      console.error('[LogsIngestion] Failed to process log:', error);
      return { success: false, error: error.message };
    }
  }
}