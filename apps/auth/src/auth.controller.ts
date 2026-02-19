import { Controller, Get } from '@nestjs/common';
import { AuthService } from './auth.service';
import { MessagePattern, Payload } from '@nestjs/microservices';
import {
    RegisterDto,
    UpdatePasswordDto,
    UpdateUserDto
} from '@app/common/dto/auth.dto';
import { GoogleAuthService } from './auth.service.google';

@Controller()
export class AuthController {
    constructor(
        private readonly authService: AuthService,
        private readonly googleAuthService: GoogleAuthService
    ) {}

    @MessagePattern('auth.register')
    async register(@Payload() registerDto: RegisterDto) {
        return this.authService.register(registerDto);
    }

    @MessagePattern('auth.login')
    async login(@Payload() loginDto: { email: string; password: string }) {
        return this.authService.login(loginDto);
    }

    @MessagePattern('auth.getAllUsers')
async getAllUsers() {
  return this.authService.getAllUsers();
}

    @MessagePattern('auth.validate')
    async validate(@Payload() data: { userId: string }) {
        return this.authService.validateUser(data.userId);
    }

    @MessagePattern('auth.updateUserDetails')
    async updateUserDetails(
        @Payload() data: { userId: string; updateUserDto: UpdateUserDto }
    ) {
        console.log('--- Incoming Payload from Gateway ---');
        console.log('Data:', data);
        console.log('User ID:', data?.userId);
        console.log('Update DTO:', data?.updateUserDto);

        return this.authService.updateUserDetails(
            data.userId,
            data.updateUserDto
        );
    }

    @MessagePattern('auth.updatePassword')
    async updatePassword(
        @Payload()
        data: {
            userId: string;
            updatePasswordDto: UpdatePasswordDto;
        }
    ) {
        return this.authService.updatePassword(
            data.userId,
            data.updatePasswordDto
        );
    }

    @MessagePattern('auth.requestPasswordReset')
    async requestPasswordReset(@Payload() data: { email: string }) {
        return this.authService.requestPasswordReset(data.email);
    }

    @MessagePattern('auth.verifyResetToken')
    async verifyResetToken(@Payload() data: { token: string }) {
        return this.authService.verifyResetToken(data.token);
    }

    @MessagePattern('auth.resetPassword')
    async resetPassword(
        @Payload() data: { token: string; newPassword: string }
    ) {
        return this.authService.resetPassword(data.token, data.newPassword);
    }

    @MessagePattern('auth.googleAuth')
    async googleAuth(@Payload() googleProfile: any) {
        try {
            console.log('📨 Received googleAuth message:', googleProfile);
            const result =
                await this.googleAuthService.authenticate(googleProfile);
            console.log('✅ Google auth result:', result);
            return result;
        } catch (error) {
            console.error('❌ Google auth controller error:', error);
            throw error;
        }
    }
    //  @MessagePattern("auth.google.callback")
    // async handleGoogleCallback(@Payload() data: { code: string; state?: string }) {
    //   // Process the OAuth callback
    //   return this.googleAuthService.handleCallback(data.code);
    // }

    @MessagePattern('auth.google.authenticate')
    async googleAuthenticate(@Payload() googleProfile: any) {
        return this.googleAuthService.authenticate(googleProfile);
    }

}