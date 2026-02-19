import { Controller } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';
import {
    EmailSettingsService,
    IDeliveryStats,
    IEmailSettings,
    IRateLimiting,
    ISenderDetails,
    ISmtpConfig
} from './EmailSettingsService';

// This is the microservice controller, listening for messages
@Controller()
export class EmailSettingsController {
    constructor(private readonly emailSettingsService: EmailSettingsService) {}

    @MessagePattern('emailsettings.get')
    async getEmailSettings(payload: {
        adminUserId: string;
    }): Promise<
        IEmailSettings | { success: boolean; message: string; error: string }
    > {
        if (!payload.adminUserId) {
            return {
                success: false,
                message: 'adminUserId is required',
                error: 'Invalid payload'
            };
        }

        try {
            return await this.emailSettingsService.getAdminEmailSettings(
                payload.adminUserId
            );
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to fetch email settings',
                error: error.name || 'Fetch Error'
            };
        }
    }

    @MessagePattern('emailsettings.validate')
    async validateEmailSettings(payload: {
        adminUserId: string;
    }): Promise<{ success: boolean; isValid: boolean; message?: string }> {
        if (!payload.adminUserId) {
            return {
                success: false,
                isValid: false,
                message: 'adminUserId is required'
            };
        }

        try {
            const isValid =
                await this.emailSettingsService.validateEmailSettings(
                    payload.adminUserId
                );
            return {
                success: true,
                isValid,
                message: isValid
                    ? 'Email settings are valid'
                    : 'Email settings are invalid or inactive'
            };
        } catch (error) {
            return {
                success: false,
                isValid: false,
                message: error.message || 'Failed to validate email settings'
            };
        }
    }

    @MessagePattern('emailsettings.getSmtpConfig')
    async getSmtpConfig(payload: {
        adminUserId: string;
    }): Promise<
        ISmtpConfig | { success: boolean; message: string; error: string }
    > {
        if (!payload.adminUserId) {
            return {
                success: false,
                message: 'adminUserId is required',
                error: 'Invalid payload'
            };
        }

        try {
            return await this.emailSettingsService.getSmtpConfig(
                payload.adminUserId
            );
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to fetch SMTP config',
                error: error.name || 'Fetch Error'
            };
        }
    }

    @MessagePattern('emailsettings.getSenderDetails')
    async getSenderDetails(payload: {
        adminUserId: string;
    }): Promise<
        ISenderDetails | { success: boolean; message: string; error: string }
    > {
        if (!payload.adminUserId) {
            return {
                success: false,
                message: 'adminUserId is required',
                error: 'Invalid payload'
            };
        }

        try {
            return await this.emailSettingsService.getSenderDetails(
                payload.adminUserId
            );
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to fetch sender details',
                error: error.name || 'Fetch Error'
            };
        }
    }

    @MessagePattern('emailsettings.getRateLimiting')
    async getRateLimiting(payload: {
        adminUserId: string;
    }): Promise<
        IRateLimiting | { success: boolean; message: string; error: string }
    > {
        if (!payload.adminUserId) {
            return {
                success: false,
                message: 'adminUserId is required',
                error: 'Invalid payload'
            };
        }

        try {
            return await this.emailSettingsService.getRateLimiting(
                payload.adminUserId
            );
        } catch (error) {
            return {
                success: false,
                message:
                    error.message || 'Failed to fetch rate limiting settings',
                error: error.name || 'Fetch Error'
            };
        }
    }

    @MessagePattern('emailsettings.getDeliveryStats')
    async getDeliveryStats(payload: {
        adminUserId: string;
    }): Promise<
        IDeliveryStats | { success: boolean; message: string; error: string }
    > {
        if (!payload.adminUserId) {
            return {
                success: false,
                message: 'adminUserId is required',
                error: 'Invalid payload'
            };
        }

        try {
            return await this.emailSettingsService.getDeliveryStats(
                payload.adminUserId
            );
        } catch (error) {
            return {
                success: false,
                message: error.message || 'Failed to fetch delivery stats',
                error: error.name || 'Fetch Error'
            };
        }
    }
}
