// apps/api-gateway/src/logs/logging.service.interceptor.ts
import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable, throwError } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { LoggerService } from './logs.service';
import { LogsGateway } from './logs.gateway';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  constructor(
    private readonly loggerService: LoggerService,
    private readonly logsGateway: LogsGateway,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const { method, url, ip, body, query, params } = request;
    const userAgent = request.get('user-agent') || '';
    const startTime = Date.now();

    const logContext = 'HTTP';
    const requestId = this.generateRequestId();

    // Log incoming request
    this.logAndBroadcast(
      'info',
      `Incoming ${method} ${url}`,
      logContext,
      {
        ip,
        method,
        url,
        userAgent,
        body: method !== 'GET' ? body : undefined,
        query,
        params,
        timestamp: new Date().toISOString(),
        requestId,
      }
    );

    return next.handle().pipe(
      tap((data) => {
        const duration = Date.now() - startTime;
        const response = context.switchToHttp().getResponse();
        
        // Log successful response
        this.logAndBroadcast(
          'info',
          `Response ${method} ${url} - ${duration}ms`,
          logContext,
          {
            duration,
            statusCode: response.statusCode,
            method,
            url,
            requestId,
            timestamp: new Date().toISOString(),
          }
        );
      }),
      catchError((error) => {
        const duration = Date.now() - startTime;
        
        // Log error response
        this.logAndBroadcast(
          'error',
          `Error ${method} ${url}`,
          logContext,
          {
            duration,
            error: error.message,
            stack: error.stack,
            method,
            url,
            requestId,
            timestamp: new Date().toISOString(),
          }
        );

        return throwError(() => error);
      })
    );
  }

  private async logAndBroadcast(
    level: string,
    message: string,
    context: string,
    metadata: any
  ) {
    try {
      // Save to database
      await this.loggerService.log(level, message, context, metadata);

      // Broadcast via WebSocket
      const logEntry = {
        level,
        message,
        context,
        metadata,
        timestamp: new Date().toISOString(),
      };
      
      this.logsGateway.emitNewLog(logEntry);
    } catch (error) {
      console.error('[LoggingInterceptor] Failed to log:', error);
    }
  }

  private generateRequestId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
}