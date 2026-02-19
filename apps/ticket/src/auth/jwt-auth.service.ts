import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { IJwtPayload } from '@app/common/intefaces/auth.interface';

export interface DecodedUser {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    projectId?: string;
    role?: string;
}

@Injectable()
export class JwtAuthService {
    constructor(private jwtService: JwtService) {}

    /**
     * Validate JWT token and return decoded user data
     * @param token - JWT token string
     * @returns Decoded user object
     * @throws UnauthorizedException if token is invalid
     */
    async validateToken(token: string): Promise<DecodedUser> {
        try {
            const payload = this.jwtService.verify<IJwtPayload>(token);

            return {
                id: payload.sub,
                email: payload.email,
                firstName: payload.firstName,
                lastName: payload.lastName,
                projectId: (payload as any).projectId,
                role: (payload as any).role || (payload as any).userType
            };
        } catch (error) {
            throw new UnauthorizedException('Invalid token');
        }
    }

    /**
     * Decode token without verification (use with caution)
     * @param token - JWT token string
     * @returns Decoded payload or null
     */
    decodeToken(token: string): IJwtPayload | null {
        try {
            return this.jwtService.decode(token) as IJwtPayload;
        } catch {
            return null;
        }
    }
}
