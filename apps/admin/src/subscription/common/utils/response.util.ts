import { HttpStatus } from '@nestjs/common';
import type {
    ApiResponse,
    PaginatedResponse
} from '../interfaces/api-response.interface';

export class ResponseUtil {
    static success<T>(
        data: T,
        message = 'Operation successful',
        statusCode: number = HttpStatus.OK
    ): ApiResponse<T> {
        return {
            success: true,
            message,
            data,
            statusCode,
            timestamp: new Date().toISOString()
        };
    }

    static error(
        message = 'Operation failed',
        error: any = null,
        statusCode: number = HttpStatus.INTERNAL_SERVER_ERROR
    ): ApiResponse {
        return {
            success: false,
            message,
            error,
            statusCode,
            timestamp: new Date().toISOString()
        };
    }

    static paginated<T>(
        data: T[],
        page: number,
        limit: number,
        total: number,
        message = 'Data retrieved successfully'
    ): PaginatedResponse<T[]> {
        return {
            success: true,
            message,
            data,
            statusCode: HttpStatus.OK,
            timestamp: new Date().toISOString(),
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            }
        };
    }
}
