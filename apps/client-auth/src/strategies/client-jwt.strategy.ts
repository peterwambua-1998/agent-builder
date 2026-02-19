import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class ClientJwtStrategy extends PassportStrategy(
    Strategy,
    'client-jwt'
) {
    constructor(private configService: ConfigService) {
        const jwtSecret = configService.get<string>('JWT_CLIENT_SECRET');
        if (!jwtSecret) {
            throw new Error(
                'JWT_SECRET is not defined in environment variables'
            );
        }
        super({
            jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
            ignoreExpiration: false,
            secretOrKey: jwtSecret
        });
    }

    async validate(payload: any) {
        if (payload.type !== 'client') {
            throw new UnauthorizedException('Invalid token type');
        }

        return {
            email: payload.email,
            contactId: payload.contactId
        };
    }
}
