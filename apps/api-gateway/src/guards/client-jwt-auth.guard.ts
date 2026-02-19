import {
    Injectable,
    CanActivate,
    ExecutionContext,
    UnauthorizedException,
    Inject
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import * as jwt from 'jsonwebtoken';

@Injectable()
export class ClientJwtAuthGuard implements CanActivate {
    constructor(
        @Inject('CLIENT_AUTH_SERVICE')
        private readonly clientAuthService: ClientProxy,
        private configService: ConfigService
    ) {}

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const request = context.switchToHttp().getRequest();
        const authHeader = request.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            throw new UnauthorizedException('No token provided');
        }

        const token = authHeader.substring(7);

        try {
            // Verify JWT token
            const secret = this.configService.get('JWT_CLIENT_SECRET');
            const payload = jwt.verify(token, secret) as any;

            // Validate that this is a client token
            if (payload.type !== 'client') {
                throw new UnauthorizedException('Invalid token type');
            }

            // Validate session with client-auth microservice
            const validationResult = await firstValueFrom(
                this.clientAuthService.send('client-auth.validate', { token })
            );

            if (!validationResult) {
                throw new UnauthorizedException('Invalid session');
            }

            // Attach client data to request
            request.client = {
                email: validationResult.email,
                contactId: validationResult.contactId
            };

            return true;
        } catch (error) {
            if (error instanceof UnauthorizedException) {
                throw error;
            }
            throw new UnauthorizedException('Invalid or expired token');
        }
    }
}
