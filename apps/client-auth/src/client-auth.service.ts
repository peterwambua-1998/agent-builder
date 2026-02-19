import {
    Injectable,
    Logger,
    BadRequestException,
    UnauthorizedException,
    NotFoundException
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { ClientVerificationCode } from './models/verification-code.model';
import { ClientSession } from './models/client-session.model';
import { EmailService } from './services/email.service';
import { Op } from 'sequelize';

@Injectable()
export class ClientAuthService {
    private readonly logger = new Logger(ClientAuthService.name);

    constructor(
        @InjectModel(ClientVerificationCode)
        private verificationCodeModel: typeof ClientVerificationCode,
        @InjectModel(ClientSession)
        private sessionModel: typeof ClientSession,
        private jwtService: JwtService,
        private emailService: EmailService,
        private configService: ConfigService
    ) {}

    /**
     * Generate a 6-digit verification code
     */
    private generateVerificationCode(): string {
        return Math.floor(100000 + Math.random() * 900000).toString();
    }

    /**
     * Check rate limiting for verification code requests
     */
    private async checkRateLimit(email: string): Promise<void> {
        const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);

        const recentCodes = await this.verificationCodeModel.count({
            where: {
                email,
                expiresAt: {
                    [Op.gte]: oneHourAgo
                }
            }
        });

        if (recentCodes >= 3) {
            throw new BadRequestException(
                'Too many verification code requests. Please try again later.'
            );
        }
    }

    /**
     * Send verification code to client email
     */
    async sendVerificationCode(
        email: string,
        contactId?: string
    ): Promise<{ success: boolean; message: string }> {
        try {
            this.logger.log(`Sending verification code to ${email}`);

            // Check rate limiting
            await this.checkRateLimit(email);

            // Generate verification code
            const code = this.generateVerificationCode();
            const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

            // Save verification code to database
            await this.verificationCodeModel.create({
                email,
                code,
                expiresAt,
                contactId: contactId || null,
                isUsed: false
            } as any);

            // Send email
            const emailSent = await this.emailService.sendVerificationCode(
                email,
                code
            );

            if (!emailSent) {
                throw new BadRequestException(
                    'Failed to send verification code email'
                );
            }

            this.logger.log(`Verification code sent successfully to ${email}`);

            return {
                success: true,
                message: 'Verification code sent to your email'
            };
        } catch (error) {
            this.logger.error(
                `Error sending verification code to ${email}:`,
                error.message
            );
            throw error;
        }
    }

    /**
     * Verify code and create session (login)
     */
    async verifyCodeAndLogin(
        email: string,
        code: string
    ): Promise<{ token: string; email: string; contactId: string | null }> {
        try {
            this.logger.log(`Verifying code for ${email}`);

            // Find valid verification code
            const verificationCode = await this.verificationCodeModel.findOne({
                where: {
                    email,
                    code,
                    isUsed: false,
                    expiresAt: {
                        [Op.gt]: new Date()
                    }
                },
                order: [['createdAt', 'DESC']]
            });

            if (!verificationCode) {
                throw new UnauthorizedException(
                    'Invalid or expired verification code'
                );
            }

            // Mark code as used
            verificationCode.isUsed = true;
            await verificationCode.save();

            // Create JWT token
            const payload = {
                email,
                contactId: verificationCode.contactId,
                type: 'client'
            };

            const token = this.jwtService.sign(payload, {
                secret: this.configService.get('JWT_CLIENT_SECRET'),
                expiresIn: '24h'
            });

            // Create session
            const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
            await this.sessionModel.create({
                email,
                token,
                expiresAt,
                contactId: verificationCode.contactId
            } as any);

            this.logger.log(`Client logged in successfully: ${email}`);

            return {
                token,
                email,
                contactId: verificationCode.contactId
            };
        } catch (error) {
            this.logger.error(
                `Error verifying code for ${email}:`,
                error.message
            );
            throw error;
        }
    }

    /**
     * Validate client session token
     */
    async validateClientSession(token: string): Promise<{
        email: string;
        contactId: string | null;
    }> {
        try {
            // Verify JWT token
            const payload = this.jwtService.verify(token, {
                secret: this.configService.get('JWT_CLIENT_SECRET')
            });

            // Check if session exists and is not expired
            const session = await this.sessionModel.findOne({
                where: {
                    token,
                    expiresAt: {
                        [Op.gt]: new Date()
                    }
                }
            });

            if (!session) {
                throw new UnauthorizedException('Invalid or expired session');
            }

            return {
                email: session.email,
                contactId: session.contactId
            };
        } catch (error) {
            this.logger.error(
                'Error validating client session:',
                error.message
            );
            throw new UnauthorizedException('Invalid or expired session');
        }
    }

    /**
     * Logout client (invalidate session)
     */
    async logout(
        token: string
    ): Promise<{ success: boolean; message: string }> {
        try {
            // Delete session
            const deleted = await this.sessionModel.destroy({
                where: { token }
            });

            if (deleted === 0) {
                throw new NotFoundException('Session not found');
            }

            this.logger.log('Client logged out successfully');

            return {
                success: true,
                message: 'Logged out successfully'
            };
        } catch (error) {
            this.logger.error('Error logging out client:', error.message);
            throw error;
        }
    }

    /**
     * Clean up expired codes and sessions (can be run periodically)
     */
    async cleanupExpired(): Promise<void> {
        try {
            const now = new Date();

            // Delete expired verification codes
            const deletedCodes = await this.verificationCodeModel.destroy({
                where: {
                    expiresAt: {
                        [Op.lt]: now
                    }
                }
            });

            // Delete expired sessions
            const deletedSessions = await this.sessionModel.destroy({
                where: {
                    expiresAt: {
                        [Op.lt]: now
                    }
                }
            });

            this.logger.log(
                `Cleanup completed: ${deletedCodes} codes, ${deletedSessions} sessions deleted`
            );
        } catch (error) {
            this.logger.error('Error during cleanup:', error.message);
        }
    }
}
