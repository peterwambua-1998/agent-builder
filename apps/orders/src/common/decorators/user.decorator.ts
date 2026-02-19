import { createParamDecorator, type ExecutionContext } from '@nestjs/common';

export const User = createParamDecorator(
    (data: unknown, ctx: ExecutionContext) => {
        const request = ctx.switchToHttp().getRequest();
        console.log('🔍 DEBUG - Request user from decorator:', request.user);
        return request.user;
    }
);
