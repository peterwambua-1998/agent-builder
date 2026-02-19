// apps/libs/shared/src/logging/global-logging.interceptor.ts
import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable, throwError } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { MicroserviceLoggerService } from './microservice-logger.service';

@Injectable()
export class GlobalLoggingInterceptor implements NestInterceptor {
  constructor(private readonly logger: MicroserviceLoggerService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const contextType = context.getType();
    const handler = context.getHandler();
    const controller = context.getClass();
    
    // Get method and controller names
    const methodName = handler.name;
    const controllerName = controller.name;
    const logContext = `${controllerName}.${methodName}`;

    // Get request data
    let requestData: any = {};
    
    if (contextType === 'rpc') {
      // For microservice RPC calls
      const rpcContext = context.switchToRpc();
      requestData = {
        pattern: rpcContext.getContext(),
        data: rpcContext.getData(),
      };
    } else if (contextType === 'http') {
      // For HTTP requests
      const httpContext = context.switchToHttp();
      const request = httpContext.getRequest();
      requestData = {
        method: request.method,
        url: request.url,
        body: request.body,
        params: request.params,
        query: request.query,
      };
    }

    const startTime = Date.now();

    // Log the incoming request
    this.logger.log(
      `Incoming ${contextType.toUpperCase()} request`,
      logContext,
      {
        ...requestData,
        timestamp: new Date(),
      }
    );

    return next.handle().pipe(
      tap((data) => {
        const duration = Date.now() - startTime;
        
        // Log successful response
        this.logger.log(
          `Request completed successfully`,
          logContext,
          {
            duration: `${duration}ms`,
            hasData: !!data,
            timestamp: new Date(),
          }
        );
      }),
      catchError((error) => {
        const duration = Date.now() - startTime;
        
        // Log error
        this.logger.error(
          `Request failed: ${error.message}`,
          error.stack,
          logContext,
          {
            duration: `${duration}ms`,
            errorName: error.name,
            errorCode: error.code || error.status,
            timestamp: new Date(),
          }
        );

        return throwError(() => error);
      })
    );
  }
}