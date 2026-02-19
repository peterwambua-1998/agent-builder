export class ApiResponseDto<T> {
    success: boolean;
    message: string;
    data?: T;
    errors?: any[];
    timestamp: string;
    path?: string;

    constructor(partial: Partial<ApiResponseDto<T>>) {
        this.success = partial.success || false;
        this.message = partial.message || '';
        this.data = partial.data;
        this.errors = partial.errors;
        this.timestamp = partial.timestamp || new Date().toISOString();
        this.path = partial.path;
    }

    static success<T>(
        data?: T,
        message = 'Operation successful'
    ): ApiResponseDto<T> {
        return new ApiResponseDto<T>({
            success: true,
            message,
            data,
            timestamp: new Date().toISOString()
        });
    }

    static error(
        message = 'Operation failed',
        errors?: any[]
    ): ApiResponseDto<null> {
        return new ApiResponseDto<null>({
            success: false,
            message,
            errors,
            timestamp: new Date().toISOString()
        });
    }
}
