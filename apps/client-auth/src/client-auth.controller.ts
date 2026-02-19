import { Controller, Logger } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { ClientAuthService } from './client-auth.service';
import {
    SendVerificationCodeDto,
    VerifyCodeDto,
    ValidateClientTokenDto
} from './dto/client-auth.dto';

@Controller()
export class ClientAuthController {
    private readonly logger = new Logger(ClientAuthController.name);

    constructor(private readonly clientAuthService: ClientAuthService) {}

    @MessagePattern('client-auth.sendCode')
    async sendVerificationCode(
        @Payload() payload: SendVerificationCodeDto
    ): Promise<{ success: boolean; message: string }> {
        try {
            this.logger.log(
                `sendVerificationCode called for email: ${payload.email}`
            );

            const result = await this.clientAuthService.sendVerificationCode(
                payload.email
            );

            return result;
        } catch (error) {
            this.logger.error(
                `Error in sendVerificationCode: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    @MessagePattern('client-auth.verifyCode')
    async verifyCode(
        @Payload() payload: VerifyCodeDto
    ): Promise<{ token: string; email: string; contactId: string | null }> {
        try {
            this.logger.log(`verifyCode called for email: ${payload.email}`);

            const result = await this.clientAuthService.verifyCodeAndLogin(
                payload.email,
                payload.code
            );

            return result;
        } catch (error) {
            this.logger.error(
                `Error in verifyCode: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    @MessagePattern('client-auth.validate')
    async validateClientToken(
        @Payload() payload: ValidateClientTokenDto
    ): Promise<{
        email: string;
        contactId: string | null;
    }> {
        try {
            this.logger.log('validateClientToken called');

            const result = await this.clientAuthService.validateClientSession(
                payload.token
            );

            return result;
        } catch (error) {
            this.logger.error(
                `Error in validateClientToken: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }

    @MessagePattern('client-auth.logout')
    async logout(
        @Payload() payload: { token: string }
    ): Promise<{ success: boolean; message: string }> {
        try {
            this.logger.log('logout called');

            const result = await this.clientAuthService.logout(payload.token);

            return result;
        } catch (error) {
            this.logger.error(`Error in logout: ${error.message}`, error.stack);
            throw error;
        }
    }

    @MessagePattern('client-auth.cleanup')
    async cleanupExpired(): Promise<{ success: boolean; message: string }> {
        try {
            this.logger.log('cleanupExpired called');

            await this.clientAuthService.cleanupExpired();

            return {
                success: true,
                message: 'Cleanup completed successfully'
            };
        } catch (error) {
            this.logger.error(
                `Error in cleanupExpired: ${error.message}`,
                error.stack
            );
            throw error;
        }
    }
}
