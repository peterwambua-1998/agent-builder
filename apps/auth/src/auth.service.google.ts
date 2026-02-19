import {
    BadRequestException,
    Injectable,
    InternalServerErrorException
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { User } from './models/user.model';
import { InjectModel } from '@nestjs/sequelize';
import { IJwtPayload } from '@app/common/intefaces/auth.interface';

interface GoogleProfile {
    email: string;
    firstName: string;
    lastName: string;
    googleId: string;
    avatar?: string;
}

@Injectable()
export class GoogleAuthService {
    constructor(
        @InjectModel(User) private readonly userModel: typeof User, // <-- Injected model
        private readonly jwtService: JwtService
    ) {}

    async authenticate(googleProfile: GoogleProfile): Promise<any> {
        try {
            console.log(
                '🔍 GoogleAuthService.authenticate called with:',
                googleProfile
            );

            const { email, firstName, lastName, googleId, avatar } =
                googleProfile;

            if (!email) {
                console.error('❌ No email in Google profile');
                throw new BadRequestException(
                    'Email is required from Google profile'
                );
            }

            console.log('📧 Looking for user with email:', email);

            // Try to find existing user by email
            let user = await this.userModel.findOne({
                where: { email }
            });

            console.log('👤 Found existing user?', !!user);

            // If user doesn't exist, create a new one
            if (!user) {
                console.log('➕ Creating new user for:', email);
                user = await this.userModel.create({
                    email,
                    firstName,
                    lastName,
                    googleId,
                    avatar,
                    password: null as any, // No password for OAuth users
                    isActive: true
                });
                console.log('✅ User created successfully:', user.id);
            } else {
                // Update googleId if not already set
                if (!user.googleId) {
                    console.log('🔄 Updating existing user with googleId');
                    await user.update({ googleId, avatar });
                }
            }

            console.log('🔐 Generating JWT token');
            const token = this.generateToken(user);

            const response = {
                success: true,
                user: this.sanitizeUser(user),
                accessToken: token
            };

            console.log('✅ Google auth successful for:', email);
            return response;
        } catch (error: any) {
            console.error('❌ Google auth error:', error);
            console.error('Error stack:', error.stack);
            throw new InternalServerErrorException({
                message: error.message || 'Google authentication failed',
                details: error.toString()
            });
        }
    }

    private generateToken(user: User): string {
        const payload: IJwtPayload = {
            sub: user.id,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName
        };
        return this.jwtService.sign(payload);
    }

    private sanitizeUser(user: User): any {
        const { password, ...result } = user.toJSON ? user.toJSON() : user;
        return result;
    }
}
