import {
    Injectable,
    type NestInterceptor,
    type ExecutionContext,
    type CallHandler,
    Logger
} from '@nestjs/common';
import type { Observable } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { throwError } from 'rxjs';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
    private readonly logger = new Logger(LoggingInterceptor.name);

    intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
        const request = context.switchToHttp().getRequest();
        const { method, url, body, params, query } = request;
        const startTime = Date.now();

        this.logger.log(`Incoming Request: ${method} ${url}`, {
            params,
            query,
            bodySize: JSON.stringify(body || {}).length,
            timestamp: new Date().toISOString()
        });

        return next.handle().pipe(
            tap((response) => {
                const duration = Date.now() - startTime;
                this.logger.log(
                    `Request Completed: ${method} ${url} - ${duration}ms`,
                    {
                        success: response?.success || true,
                        dataSize: JSON.stringify(response?.data || {}).length,
                        duration,
                        timestamp: new Date().toISOString()
                    }
                );
            }),
            catchError((error) => {
                const duration = Date.now() - startTime;
                this.logger.error(
                    `Request Failed: ${method} ${url} - ${duration}ms`,
                    {
                        error: error.message,
                        status: error.status,
                        duration,
                        timestamp: new Date().toISOString()
                    }
                );
                return throwError(() => error);
            })
        );
    }
}
