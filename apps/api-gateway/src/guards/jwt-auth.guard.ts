import {
    CanActivate,
    ExecutionContext,
    Inject,
    Injectable
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import * as jwt from 'jsonwebtoken';
import { UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '../decorators/user.decorator';

@Injectable()
export class JwtAuthGuard implements CanActivate {
    constructor(
        @Inject('AUTH_SERVICE') private authClient: ClientProxy,
        private configService: ConfigService, // Inject ConfigService if needed
        private reflector: Reflector
    ) {}

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const isPublic = this.reflector.getAllAndOverride<boolean>(
            IS_PUBLIC_KEY,
            [context.getHandler(), context.getClass()]
        );
        if (isPublic) {
            return true; // skip guard for public routes
        }
        const request = context.switchToHttp().getRequest();
        const token = this.extractTokenFromHeader(request);
        if (!token) {
            throw new UnauthorizedException('Token not found');
        }
        try {
            const jwtSecret = this.configService.get('JWT_SECRET');
            if (!jwtSecret) {
                throw new UnauthorizedException('JWT secret not configured');
            }
            const payload = jwt.verify(token, jwtSecret) as jwt.JwtPayload;

            // validate user still exists in the database
            const user = await firstValueFrom(
                this.authClient.send('auth.validate', {
                    userId: payload.sub
                })
            );

            if (!user) {
                throw new UnauthorizedException('User not found');
            }

            request.user = user; // Attach user to request object

            return true;
        } catch (error) {
            throw new UnauthorizedException('Invalid token');
        }
    }

    private extractTokenFromHeader(request: any): string | undefined {
        const [type, token] = request.headers.authorization?.split(' ') ?? [];
        return type === 'Bearer' ? token : undefined;
    }
}
