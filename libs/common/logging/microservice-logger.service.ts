// apps/libs/shared/src/logging/microservice-logger.service.ts
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class MicroserviceLoggerService {
  private readonly apiGatewayUrl: string;
  private readonly serviceName: string;

  constructor(private readonly configService: ConfigService) {
    this.apiGatewayUrl = this.configService.get(
      'API_GATEWAY_URL',
      'http://localhost:3000'
    );
    this.serviceName = this.configService.get('SERVICE_NAME', 'unknown-service');
  }

  private async sendLog(
    level: string,
    message: string,
    context?: string,
    metadata?: any
  ) {
    const logEntry = {
      level,
      message,
      context: context || 'MicroserviceLogger',
      metadata: {
        ...metadata,
        service: this.serviceName,
        timestamp: new Date(),
      },
    };

    try {
      // Send to API Gateway via HTTP
      await fetch(`${this.apiGatewayUrl}/api/logs/ingest`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(logEntry),
      }).catch((err) => {
        // Silent fail - don't break the application if logging fails
        console.error('[MicroserviceLogger] Failed to send log:', err.message);
      });
    } catch (error) {
      // Silent fail
      console.error('[MicroserviceLogger] Failed to send log:', error);
    }
  }

  async log(message: string, context?: string, metadata?: any) {
    return this.sendLog('info', message, context, metadata);
  }

  async error(message: string, trace?: string, context?: string, metadata?: any) {
    return this.sendLog('error', message, context, { ...metadata, trace });
  }

  async warn(message: string, context?: string, metadata?: any) {
    return this.sendLog('warn', message, context, metadata);
  }

  async debug(message: string, context?: string, metadata?: any) {
    return this.sendLog('debug', message, context, metadata);
  }
}