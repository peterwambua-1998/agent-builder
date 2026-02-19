import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';

export interface ISmtpConfig {
    server: string;
    port: number;
    security: string;
    username: string;
    password: string;
}

export interface ISenderDetails {
    fromName: string;
    fromEmail: string;
    replyToEmail: string;
}

export interface IEmailFormatting {
    defaultFormat: string;
    encoding: string;
    characterSet: string;
}

export interface ISecuritySettings {
    enableDKIM: boolean;
    enableSPF: boolean;
    enableDMARC: boolean;
}

export interface IRateLimiting {
    enabled: boolean;
    maxEmailsPerDay: number;
    maxEmailsPerHour: number;
    throttlingRate: number;
}

export interface IBulkEmailConfig {
    batchSize: number;
    batchInterval: number;
}

export interface IFailedEmailHandling {
    autoRetry: boolean;
    maxRetryAttempts: number;
    retryInterval: number;
}

export interface IDeliveryStats {
    totalSent: number;
    delivered: number;
    opened: number;
    bounced: number;
    openRate: number;
    bounceRate: number;
    deliveryRate: number;
}

export interface IEmailSettings {
    smtpConfig: ISmtpConfig;
    senderDetails: ISenderDetails;
    emailFormatting: IEmailFormatting;
    securitySettings: ISecuritySettings;
    rateLimiting: IRateLimiting;
    bulkEmailConfig: IBulkEmailConfig;
    failedEmailHandling: IFailedEmailHandling;
    deliveryStats: IDeliveryStats;
    id: string;
    adminUserId: string;
    isActive: boolean;
    lastTested: string;
    createdAt: string;
    updatedAt: string;
}

@Injectable()
export class EmailSettingsService {
    private readonly apiBaseUrl: string;

    constructor(
        private readonly configService: ConfigService,
        private readonly httpService: HttpService
    ) {
        // Get the base URL from environment variables
        this.apiBaseUrl =
            this.configService.get<string>('API_BASE_URL') ||
            'http://localhost:8080/api';
    }

    async getAdminEmailSettings(adminUserId: string): Promise<IEmailSettings> {
        try {
            const url = `${this.apiBaseUrl}/email-settings`;

            // Make the HTTP GET request
            const response = await firstValueFrom(
                this.httpService.get<IEmailSettings>(url, {
                    params: { adminUserId }, // Send adminUserId as query parameter if needed
                    timeout: 5000 // 5 second timeout
                })
            );

            if (!response.data) {
                throw new HttpException(
                    'No email settings found',
                    HttpStatus.NOT_FOUND
                );
            }

            return response.data;
        } catch (error) {
            if (error.response) {
                // The request was made and the server responded with a status code
                // that falls out of the range of 2xx
                throw new HttpException(
                    error.response.data?.message ||
                        'Failed to fetch email settings',
                    error.response.status
                );
            } else if (error.request) {
                // The request was made but no response was received
                throw new HttpException(
                    'Email settings service is unavailable',
                    HttpStatus.SERVICE_UNAVAILABLE
                );
            } else {
                // Something happened in setting up the request that triggered an Error
                throw new HttpException(
                    error.message || 'Failed to fetch email settings',
                    HttpStatus.INTERNAL_SERVER_ERROR
                );
            }
        }
    }

    async validateEmailSettings(adminUserId: string): Promise<boolean> {
        try {
            const settings = await this.getAdminEmailSettings(adminUserId);

            // Basic validation checks
            if (!settings.isActive) {
                return false;
            }

            if (!settings.smtpConfig.server || !settings.smtpConfig.username) {
                return false;
            }

            return true;
        } catch (error) {
            return false;
        }
    }

    async getSmtpConfig(adminUserId: string): Promise<ISmtpConfig> {
        const settings = await this.getAdminEmailSettings(adminUserId);
        return settings.smtpConfig;
    }

    async getSenderDetails(adminUserId: string): Promise<ISenderDetails> {
        const settings = await this.getAdminEmailSettings(adminUserId);
        return settings.senderDetails;
    }

    async getRateLimiting(adminUserId: string): Promise<IRateLimiting> {
        const settings = await this.getAdminEmailSettings(adminUserId);
        return settings.rateLimiting;
    }

    async getDeliveryStats(adminUserId: string): Promise<IDeliveryStats> {
        const settings = await this.getAdminEmailSettings(adminUserId);
        return settings.deliveryStats;
    }
}
