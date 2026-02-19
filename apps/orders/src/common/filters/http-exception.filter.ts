import {
    type ExceptionFilter,
    Catch,
    type ArgumentsHost,
    HttpException,
    HttpStatus,
    Logger
} from '@nestjs/common';
import type { Request, Response } from 'express';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
    private readonly logger = new Logger(HttpExceptionFilter.name);

    catch(exception: unknown, host: ArgumentsHost) {
        const ctx = host.switchToHttp();
        const response = ctx.getResponse<Response>();
        const request = ctx.getRequest<Request>();

        let status = HttpStatus.INTERNAL_SERVER_ERROR;
        let message = 'Internal server error';
        let error = 'Unknown error';

        if (exception instanceof HttpException) {
            status = exception.getStatus();
            const exceptionResponse = exception.getResponse();

            if (
                typeof exceptionResponse === 'object' &&
                exceptionResponse !== null
            ) {
                message =
                    (exceptionResponse as any).message || exception.message;
                error = (exceptionResponse as any).error || 'Http Exception';
            } else {
                message = exceptionResponse;
            }
        } else if (exception instanceof Error) {
            message = exception.message;
            error = exception.name;
        }

        const errorResponse = {
            success: false,
            statusCode: status,
            message,
            error,
            path: request.url,
            method: request.method,
            timestamp: new Date().toISOString()
        };

        this.logger.error(`HTTP Exception: ${request.method} ${request.url}`, {
            ...errorResponse,
            stack: exception instanceof Error ? exception.stack : undefined
        });

        response.status(status).json(errorResponse);
    }
}
