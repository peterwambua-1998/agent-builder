import { Controller } from '@nestjs/common';
import { MessagePattern, RpcException } from '@nestjs/microservices';
import { SmsProviderService } from '../services/sms-provider.service';
import { SmsGatewayService } from '../services/sms-gateway.service';
import {
    CreateSmsProviderDto,
    UpdateSmsProviderDto,
    SendSmsDto,
    GetSmsLogsDto
} from '../dto/sms-provider.dto';
import { SMSStatus } from '../entities/sms-log.entity';

@Controller()
export class SmsController {
    constructor(
        private readonly smsProviderService: SmsProviderService,
        private readonly smsGatewayService: SmsGatewayService
    ) {}

    @MessagePattern('sms.provider.create')
    async createProvider(data: CreateSmsProviderDto & { userId: string }) {
        try {
            const { userId, ...dto } = data;
            const provider = await this.smsProviderService.createProvider(
                dto,
                userId
            );
            return { success: true, data: provider };
        } catch (error) {
            console.error('❌ Create SMS Provider error:', error);
            throw new RpcException({
                status: 'error',
                message: error.message || 'Failed to create SMS provider',
                code: error.status || 400
            });
        }
    }

    @MessagePattern('sms.provider.update')
    async updateProvider(
        data: UpdateSmsProviderDto & { id: string; userId: string }
    ) {
        try {
            const { id, userId, ...dto } = data;
            const provider = await this.smsProviderService.updateProvider(
                id,
                dto,
                userId
            );
            return { success: true, data: provider };
        } catch (error) {
            console.error('❌ Update SMS Provider error:', error);
            throw new RpcException({
                status: 'error',
                message: error.message || 'Failed to update SMS provider',
                code: error.status || 400
            });
        }
    }

    @MessagePattern('sms.provider.delete')
    async deleteProvider(data: { id: string }) {
        try {
            const result = await this.smsProviderService.deleteProvider(
                data.id
            );
            return {
                success: result,
                message: 'SMS provider deleted successfully'
            };
        } catch (error) {
            console.error('❌ Delete SMS Provider error:', error);
            throw new RpcException({
                status: 'error',
                message: error.message || 'Failed to delete SMS provider',
                code: error.status || 400
            });
        }
    }

    @MessagePattern('sms.provider.get')
    async getProvider(data: { id: string }) {
        try {
            const provider = await this.smsProviderService.getProvider(data.id);
            return { success: true, data: provider };
        } catch (error) {
            console.error('❌ Get SMS Provider error:', error);
            throw new RpcException({
                status: 'error',
                message: error.message || 'Failed to fetch SMS provider',
                code: error.status || 404
            });
        }
    }

    @MessagePattern('sms.provider.getAll')
    async getAllProviders(data?: { active?: boolean; projectId?: string }) {
        try {
            const providers = await this.smsProviderService.getAllProviders(
                data?.active,
                data?.projectId
            );

            return { success: true, data: providers };
        } catch (error) {
            console.error('❌ Get All SMS Providers error:', error);
            throw new RpcException({
                status: 'error',
                message: error.message || 'Failed to fetch SMS providers',
                code: error.status || 500
            });
        }
    }

    // Add these three message pattern handlers to your SmsController class:

    @MessagePattern('sms.provider.toggleStatus')
    async toggleProviderStatus(data: {
        id: string;
        isActive: boolean;
        userId: string;
    }) {
        try {
            const provider = await this.smsProviderService.toggleProviderStatus(
                data.id,
                data.isActive,
                data.userId
            );
            return { success: true, data: provider };
        } catch (error) {
            console.error('❌ Toggle SMS Provider Status error:', error);
            throw new RpcException({
                status: 'error',
                message:
                    error.message || 'Failed to toggle SMS provider status',
                code: error.status || 400
            });
        }
    }

    @MessagePattern('sms.provider.setPrimary')
    async setPrimaryProvider(data: { id: string; userId: string }) {
        try {
            const provider = await this.smsProviderService.setPrimaryProvider(
                data.id,
                data.userId
            );
            return { success: true, data: provider };
        } catch (error) {
            console.error('❌ Set Primary SMS Provider error:', error);
            throw new RpcException({
                status: 'error',
                message: error.message || 'Failed to set primary SMS provider',
                code: error.status || 400
            });
        }
    }

    @MessagePattern('sms.provider.test')
    async testProvider(data: {
        id: string;
        phone_number: string;
        message?: string;
        userId: string;
    }) {
        try {
            // Validate provider
            await this.smsProviderService.testProvider(
                data.id,
                data.phone_number,
                data.message ||
                    'This is a test message from your SMS provider.',
                data.userId
            );

            // Actually send the SMS
            const result = await this.smsGatewayService.sendSms(
                data.phone_number,
                data.message ||
                    'This is a test message from your SMS provider.',
                data.id
            );

            if (result.success) {
                const provider = await this.smsProviderService.getProvider(
                    data.id
                );
                await this.smsProviderService.createSmsLog(
                    provider.id,
                    data.phone_number,
                    data.message ||
                        'This is a test message from your SMS provider.',
                    data.userId,
                    SMSStatus.SENT,
                    result.messageId,
                    { test: true }
                );
            } else {
                const provider = await this.smsProviderService.getProvider(
                    data.id
                );
                await this.smsProviderService.createSmsLog(
                    provider.id,
                    data.phone_number,
                    data.message ||
                        'This is a test message from your SMS provider.',
                    data.userId,
                    SMSStatus.FAILED,
                    undefined,
                    { test: true },
                    result.error
                );
            }

            return {
                success: result.success,
                messageId: result.messageId,
                error: result.error,
                message: result.success
                    ? 'Test SMS sent successfully'
                    : 'Failed to send test SMS'
            };
        } catch (error) {
            console.error('❌ Test SMS Provider error:', error);
            throw new RpcException({
                status: 'error',
                message: error.message || 'Failed to test SMS provider',
                code: error.status || 500
            });
        }
    }

    @MessagePattern('sms.send')
    async sendSms(data: SendSmsDto & { userId: string }) {
        try {
            const { userId, phone_number, message, provider_id } = data;

            // Send SMS
            const result = await this.smsGatewayService.sendSms(
                phone_number,
                message,
                provider_id
            );

            if (result.success) {
                const provider = provider_id
                    ? await this.smsProviderService.getProvider(provider_id)
                    : await this.smsProviderService.getPrimaryProvider();

                await this.smsProviderService.createSmsLog(
                    provider.id,
                    phone_number,
                    message,
                    userId,
                    SMSStatus.SENT,
                    result.messageId,
                    {}
                );
            }

            return {
                success: result.success,
                messageId: result.messageId,
                error: result.error
            };
        } catch (error) {
            console.error('❌ Send SMS error:', error);
            throw new RpcException({
                status: 'error',
                message: error.message || 'Failed to send SMS',
                code: error.status || 500
            });
        }
    }

    @MessagePattern('sms.logs.get')
    async getSmsLogs(data: GetSmsLogsDto) {
        try {
            const result = await this.smsProviderService.getSmsLogs(
                data.provider_id,
                data.status,
                data.skip,
                data.take
            );
            return { success: true, data: result };
        } catch (error) {
            console.error('❌ Get SMS Logs error:', error);
            throw new RpcException({
                status: 'error',
                message: error.message || 'Failed to fetch SMS logs',
                code: error.status || 500
            });
        }
    }
}
