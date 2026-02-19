import { HttpException, Logger } from '@nestjs/common';

const logger = new Logger('HandleRequest');

// utils/handle-request.ts
export const handleRequest = async <T>(
    fn: () => Promise<T>,
    errorMsg: string,
    statusCode = 400
): Promise<HttpException | T> => {
    try {
        return await fn();
    } catch (err) {
        logger.error(
            `${errorMsg}: ${err instanceof Error ? err.message : typeof err === 'string' ? err : JSON.stringify(err)}`,
            err instanceof Error ? err.stack : undefined
        );
        throw new HttpException(errorMsg, statusCode);
    }
};
