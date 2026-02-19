import {
    Injectable,
    UnauthorizedException,
    ConflictException,
    Inject,
    NotFoundException,
    BadRequestException,
    InternalServerErrorException
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ClientProxy } from '@nestjs/microservices';
import { InjectModel } from '@nestjs/sequelize';
import { User } from './models/user.model';
import { Member } from './members/models/member.model';
import {
    RegisterDto,
    LoginDto,
    UpdateUserDto,
    UpdatePasswordDto
} from '@app/common/dto/auth.dto';
import {
    GoogleProfile,
    IAuthResponse,
    IJwtPayload
} from '@app/common/intefaces/auth.interface';
import { firstValueFrom } from 'rxjs';
import * as crypto from 'crypto';
import { EmailService } from './members/email-settings.service';

@Injectable()
export class AuthService {
    constructor(
        @InjectModel(User)
        private userModel: typeof User,
        @InjectModel(Member)
        private memberModel: typeof Member,
        private jwtService: JwtService,
        private emailService: EmailService
    ) {}

    async register(registerDto: RegisterDto): Promise<any> {
        try {
            const { email, firstName, lastName, password } = registerDto;

            console.log('📝 Registration - Attempting to register:', email);

            // Check if user exists in auth database
            const existingUser = await this.userModel.findOne({
                where: { email }
            });

            if (existingUser) {
                throw new ConflictException('User already exists');
            }

            // Create user in auth database
            const user = await this.userModel.create({
                email,
                firstName,
                lastName,
                password // Will be hashed by BeforeCreate hook
            });

            console.log('✅ Registration - User created:', user.id);

            // Send registration confirmation email
            console.log('📧 Registration - Attempting to send registration email to:', email);
            try {
                const emailSent = await this.emailService.sendRegistrationEmail(
                    email,
                    firstName,
                    lastName
                );
                
                if (emailSent) {
                    console.log('✅ Registration email sent successfully to:', email);
                } else {
                    console.error('❌ Registration email returned false for:', email);
                }
            } catch (emailError) {
                console.error('❌ Failed to send registration email:', emailError.message);
                console.error('Email error stack:', emailError.stack);
                // Don't fail registration if email fails
            }

            const token = this.generateToken(user);

            return {
                success: true,
                user: this.sanitizeUser(user),
                accessToken: token
            };
        } catch (error) {
            console.log(error);
            return {
                success: false,
                error: {
                    message: error.message || 'User already exists',
                    statusCode: error.status || 401
                }
            };
        }
    }

    async login(loginDto: LoginDto): Promise<any> {
        try {
            const { email, password } = loginDto;

            // Try to find user in User table first
            let user = await this.userModel.findOne({
                where: { email }
            });

            let isMember = false;
            let member: Member | null = null;

            // If not found in User table, check Member table
            if (!user) {
                member = await this.memberModel.findOne({
                    where: { email }
                });

                if (member) {
                    isMember = true;
                    // Check if member is active
                    if (!member.isActive) {
                        throw new UnauthorizedException('Account is inactive');
                    }

                    // Fetch the user that this member belongs to
                    user = await this.userModel.findByPk(member.userId);

                    if (!user) {
                        throw new UnauthorizedException(
                            'Associated user not found'
                        );
                    }

                    // Validate member's password
                    if (!(await member.validatePassword(password))) {
                        throw new UnauthorizedException('Invalid credentials');
                    }
                } else {
                    throw new UnauthorizedException('Invalid credentials');
                }
            } else {
                // Validate user's password
                if (!(await user.validatePassword(password))) {
                    throw new UnauthorizedException('Invalid credentials');
                }
                // Update last login
                await user.update({ lastLoginAt: new Date() });
            }

            // Always generate token based on the user (even for members)
            const token = this.generateToken(user);

            return {
                success: true,
                user: isMember
                    ? this.sanitizeMember(member!)
                    : this.sanitizeUser(user!),
                userType: isMember ? 'member' : 'user',
                accessToken: token // This is now always the user's token
            };
        } catch (error) {
            console.log('auth error', error);
            return {
                success: false,
                error: {
                    message: error.message || 'Invalid credentials',
                    statusCode: error.status || 401
                }
            };
        }
    }

    async getAllUsers(): Promise<any> {
        try {
            const users = await this.userModel.findAll({
                attributes: { exclude: ['password'] },
                order: [['createdAt', 'DESC']],
            });

            return {
                success: true,
                users: users.map(user => this.sanitizeUser(user)),
                count: users.length,
            };
        } catch (error) {
            console.log('Get all users error:', error);
            throw new InternalServerErrorException('Failed to fetch users');
        }
    }

    async validateUser(id: string) {
        // Try to find in User table first
        let user = await this.userModel.findByPk(id);

        if (user) {
            return this.sanitizeUser(user);
        }

        // If not found, try Member table
        const member = await this.memberModel.findByPk(id);

        if (!member) {
            throw new UnauthorizedException('User not found or inactive');
        }

        if (!member.isActive) {
            throw new UnauthorizedException('Account is inactive');
        }

        return this.sanitizeMember(member);
    }

    async deactivateUser(id: number): Promise<void> {
        const user = await this.userModel.findByPk(id);
        if (user) {
            await user.update({ isActive: false });
        }
    }

    async deactivateMember(id: string): Promise<void> {
        const member = await this.memberModel.findByPk(id);
        if (member) {
            await member.update({ isActive: false });
        }
    }

    /**
     * Update user profile details
     */
    async updateUserDetails(
        userId: string,
        updateUserDto: UpdateUserDto
    ): Promise<any> {
        try {
            const user = await this.userModel.findByPk(userId);

            if (!user) {
                throw new NotFoundException('User not found');
            }

            // If email is being updated, check if it's already taken
            if (updateUserDto.email && updateUserDto.email !== user.email) {
                const existingUser = await this.userModel.findOne({
                    where: { email: updateUserDto.email }
                });

                if (existingUser) {
                    throw new ConflictException('Email already in use');
                }
            }

            // Update user fields
            const updateData: Partial<User> = {};
            if (updateUserDto.firstName)
                updateData.firstName = updateUserDto.firstName;
            if (updateUserDto.lastName)
                updateData.lastName = updateUserDto.lastName;
            if (updateUserDto.email) updateData.email = updateUserDto.email;

            await user.update(updateData);

            return this.sanitizeUser(user);
        } catch (error) {
            console.log('Update user error:', error);
            throw error;
        }
    }

    /**
     * Update member profile details
     */
    async updateMemberDetails(
        memberId: string,
        updateUserDto: UpdateUserDto
    ): Promise<any> {
        try {
            const member = await this.memberModel.findByPk(memberId);

            if (!member) {
                throw new NotFoundException('Member not found');
            }

            // If email is being updated, check if it's already taken
            if (updateUserDto.email && updateUserDto.email !== member.email) {
                const existingMember = await this.memberModel.findOne({
                    where: { email: updateUserDto.email }
                });

                if (existingMember) {
                    throw new ConflictException('Email already in use');
                }
            }

            // Update member fields
            const updateData: Partial<Member> = {};
            if (updateUserDto.firstName)
                updateData.firstName = updateUserDto.firstName;
            if (updateUserDto.lastName)
                updateData.lastName = updateUserDto.lastName;
            if (updateUserDto.email) updateData.email = updateUserDto.email;

            await member.update(updateData);

            return this.sanitizeMember(member);
        } catch (error) {
            console.log('Update member error:', error);
            throw error;
        }
    }

    /**
     * Update user password
     */
    async updatePassword(
        userId: string,
        updatePasswordDto: UpdatePasswordDto
    ): Promise<{ message: string }> {
        try {
            const { currentPassword, newPassword } = updatePasswordDto;

            const user = await this.userModel.findByPk(userId);

            if (!user) {
                throw new NotFoundException('User not found');
            }

            // Verify current password
            const isPasswordValid =
                await user.validatePassword(currentPassword);
            if (!isPasswordValid) {
                throw new UnauthorizedException(
                    'Current password is incorrect'
                );
            }

            // Check if new password is different from current
            const isSamePassword = await user.validatePassword(newPassword);
            if (isSamePassword) {
                throw new BadRequestException(
                    'New password must be different from current password'
                );
            }

            // Update password (will be hashed by BeforeUpdate hook)
            await user.update({ password: newPassword });

            return { message: 'Password updated successfully' };
        } catch (error) {
            console.log('Update password error:', error);
            throw error;
        }
    }

    /**
     * Update member password
     */
    async updateMemberPassword(
        memberId: string,
        updatePasswordDto: UpdatePasswordDto
    ): Promise<{ message: string }> {
        try {
            const { currentPassword, newPassword } = updatePasswordDto;

            const member = await this.memberModel.findByPk(memberId);

            if (!member) {
                throw new NotFoundException('Member not found');
            }

            // Verify current password
            const isPasswordValid =
                await member.validatePassword(currentPassword);
            if (!isPasswordValid) {
                throw new UnauthorizedException(
                    'Current password is incorrect'
                );
            }

            // Check if new password is different from current
            const isSamePassword = await member.validatePassword(newPassword);
            if (isSamePassword) {
                throw new BadRequestException(
                    'New password must be different from current password'
                );
            }

            // Update password (will be hashed by BeforeUpdate hook)
            await member.update({ password: newPassword });

            return { message: 'Password updated successfully' };
        } catch (error) {
            console.log('Update member password error:', error);
            throw error;
        }
    }

    /**
     * Request password reset - generates token and sends email
     */
    async requestPasswordReset(
        email: string
    ): Promise<{ success: boolean; message: string }> {
        try {
            // Try to find user first
            let user = await this.userModel.findOne({ where: { email } });
            let member: Member | null = null;
            let isUserType = true;
            let firstName = '';

            // If not found in users, check members
            if (!user) {
                member = await this.memberModel.findOne({ where: { email } });
                if (!member) {
                    // For security, don't reveal if email exists or not
                    return {
                        success: true,
                        message:
                            'If the email exists, a password reset link has been sent'
                    };
                }
                isUserType = false;
                firstName = member.firstName;
            } else {
                firstName = user.firstName;
            }

            // Generate reset token
            const resetToken = crypto.randomBytes(32).toString('hex');
            const resetTokenExpiry = new Date(Date.now() + 3600000); // 1 hour from now

            // Save token to database
            if (isUserType && user) {
                await user.update({
                    resetPasswordToken: resetToken,
                    resetPasswordExpires: resetTokenExpiry
                });
            } else if (member) {
                await member.update({
                    resetPasswordToken: resetToken,
                    resetPasswordExpires: resetTokenExpiry
                });
            }

            // Send password reset email
            const emailSent = await this.emailService.sendPasswordResetEmail(
                email,
                resetToken,
                firstName
            );

            if (!emailSent) {
                console.error('Failed to send password reset email to:', email);
                // Don't throw error to avoid revealing if email exists
            }

            return {
                success: true,
                message:
                    'If the email exists, a password reset link has been sent'
            };
        } catch (error) {
            console.log('Request password reset error:', error);
            throw new InternalServerErrorException(
                'Failed to process password reset request'
            );
        }
    }

    /**
     * Verify reset token validity
     */
    async verifyResetToken(
        token: string
    ): Promise<{ valid: boolean; email?: string }> {
        try {
            // Check users table
            const user = await this.userModel.findOne({
                where: { resetPasswordToken: token }
            });

            if (
                user &&
                user.resetPasswordExpires &&
                user.resetPasswordExpires > new Date()
            ) {
                return { valid: true, email: user.email };
            }

            // Check members table
            const member = await this.memberModel.findOne({
                where: { resetPasswordToken: token }
            });

            if (
                member &&
                member.resetPasswordExpires &&
                member.resetPasswordExpires > new Date()
            ) {
                return { valid: true, email: member.email };
            }

            return { valid: false };
        } catch (error) {
            console.log('Verify reset token error:', error);
            return { valid: false };
        }
    }

    /**
     * Reset password using token
     */
    async resetPassword(
        token: string,
        newPassword: string
    ): Promise<{ success: boolean; message: string }> {
        try {
            // Check users table
            let user = await this.userModel.findOne({
                where: { resetPasswordToken: token }
            });

            if (user) {
                // Verify token hasn't expired
                if (
                    !user.resetPasswordExpires ||
                    user.resetPasswordExpires < new Date()
                ) {
                    throw new BadRequestException('Reset token has expired');
                }

                // Update password and clear reset token
                await user.update({
                    password: newPassword, // Will be hashed by BeforeUpdate hook
                    resetPasswordToken: null,
                    resetPasswordExpires: null
                });

                return {
                    success: true,
                    message: 'Password has been reset successfully'
                };
            }

            // Check members table
            const member = await this.memberModel.findOne({
                where: { resetPasswordToken: token }
            });

            if (member) {
                // Verify token hasn't expired
                if (
                    !member.resetPasswordExpires ||
                    member.resetPasswordExpires < new Date()
                ) {
                    throw new BadRequestException('Reset token has expired');
                }

                // Update password and clear reset token
                await member.update({
                    password: newPassword, // Will be hashed by BeforeUpdate hook
                    resetPasswordToken: null,
                    resetPasswordExpires: null
                });

                return {
                    success: true,
                    message: 'Password has been reset successfully'
                };
            }

            throw new BadRequestException('Invalid or expired reset token');
        } catch (error) {
            console.log('Reset password error:', error);
            if (error instanceof BadRequestException) {
                throw error;
            }
            throw new InternalServerErrorException('Failed to reset password');
        }
    }

    async googleAuth(googleProfile: GoogleProfile): Promise<any> {
        try {
            const { email, firstName, lastName, googleId, avatar } =
                googleProfile;

            console.log('🔍 Google Auth - Looking for user:', email);

            let user = await this.userModel.findOne({
                where: [{ email }, { googleId }]
            });

            let isNewUser = false;

            // If user doesn't exist, create a new one
            if (!user) {
                console.log('📝 Google Auth - Creating new user for:', email);
                
                user = await this.userModel.create({
                    email,
                    firstName,
                    lastName,
                    googleId,
                    avatar,
                    provider: 'google',
                    password: null
                });
                isNewUser = true;

                console.log('✅ Google Auth - New user created:', user.id);

                // Send registration email for new Google users
                console.log('📧 Google Auth - Attempting to send registration email to:', email);
                try {
                    const emailSent = await this.emailService.sendRegistrationEmail(
                        email,
                        firstName,
                        lastName
                    );
                    
                    if (emailSent) {
                        console.log('✅ Registration email sent successfully to new Google user:', email);
                    } else {
                        console.error('❌ Registration email returned false for:', email);
                    }
                } catch (emailError) {
                    console.error('❌ Failed to send registration email:', emailError.message);
                    console.error('Email error stack:', emailError.stack);
                    // Don't fail registration if email fails
                }
            } else {
                console.log('👤 Google Auth - Existing user found:', user.id);
                if (!user.googleId) {
                    console.log('🔗 Google Auth - Linking Google account to existing user');
                    await user.update({ googleId, avatar, provider: 'google' });
                }
            }

            const token = this.generateToken(user);

            return {
                success: true,
                user: this.sanitizeUser(user),
                accessToken: token,
                isNewUser // Optional: inform frontend if this is a new user
            };
        } catch (error) {
            console.log('Google auth error:', error);
            return {
                success: false,
                error: {
                    message: error.message || 'Google authentication failed',
                    statusCode: error.status || 500
                }
            };
        }
    }

    private generateToken(
        entity: User | Member,
        isMember: boolean = false
    ): string {
        const payload: IJwtPayload & { userType?: string } = {
            sub: entity.id,
            email: entity.email,
            firstName: entity.firstName,
            lastName: entity.lastName,
            userType: isMember ? 'member' : 'user'
        };
        return this.jwtService.sign(payload);
    }

    private sanitizeUser(user: User) {
        const { password, ...result } = user.toJSON();
        return result;
    }

    private sanitizeMember(member: Member) {
        const { password, ...result } = member.toJSON();
        return result;
    }
}