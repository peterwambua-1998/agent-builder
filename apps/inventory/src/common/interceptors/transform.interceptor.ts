import {
    Injectable,
    type NestInterceptor,
    type ExecutionContext,
    type CallHandler
} from '@nestjs/common';
import type { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface Response<T> {
    data: T;
    meta?: {
        [key: string]: any;
    };
}

@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<
    T,
    Response<T>
> {
    intercept(
        context: ExecutionContext,
        next: CallHandler
    ): Observable<Response<T>> {
        return next.handle().pipe(
            map((data) => {
                if (
                    data &&
                    typeof data === 'object' &&
                    'total' in data &&
                    'pages' in data
                ) {
                    // Handle paginated responses
                    const { total, pages, current_page, ...rest } = data;
                    return {
                        data: rest,
                        meta: {
                            total,
                            pages,
                            current_page
                        }
                    };
                }
                return { data };
            })
        );
    }
}
