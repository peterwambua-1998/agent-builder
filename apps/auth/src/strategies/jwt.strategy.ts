import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { IJwtPayload } from '@app/common/intefaces/auth.interface';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
    constructor(private configService: ConfigService) {
        //check if JWT_SECRET is set in the environment variables
        //
        const jwtSecret = configService.get<string>('JWT_SECRET');
        console.log(jwtSecret);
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

    async validate(payload: IJwtPayload) {
        console.log('validation payload: ===', payload);

        return {
            userId: payload.sub,
            email: payload.email
            // username: payload.firstName,
        };
    }
}
