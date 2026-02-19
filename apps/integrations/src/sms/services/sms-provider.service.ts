import {
    Injectable,
    BadRequestException,
    NotFoundException
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { SmsProvider, SMSProviderType } from '../entities/sms-provider.entity';
import { SmsLog, SMSStatus } from '../entities/sms-log.entity';
import {
    CreateSmsProviderDto,
    UpdateSmsProviderDto
} from '../dto/sms-provider.dto';
import { SmsGatewayFactory } from './sms-gateway.factory';

@Injectable()
export class SmsProviderService {
    constructor(
        @InjectModel(SmsProvider) private smsProviderModel: typeof SmsProvider,
        @InjectModel(SmsLog) private smsLogModel: typeof SmsLog,
        private smsGatewayFactory: SmsGatewayFactory
    ) {}

    async createProvider(
        dto: CreateSmsProviderDto,
        userId: string
    ): Promise<SmsProvider> {
        // // Check if provider name already exists
        // const existing = await this.smsProviderModel.findOne({
        //   where: { name: dto.name },
        // });

        // if (existing) {
        //   throw new BadRequestException(`Provider with name "${dto.name}" already exists`);
        // }

        // If marking as primary, unset other primary providers
        if (dto.is_primary) {
            await this.smsProviderModel.update(
                { is_primary: false },
                { where: { is_primary: true } }
            );
        }

        return this.smsProviderModel.create({
            ...dto,
            created_by: userId,
            userId: userId
        } as any);
    }

    async updateProvider(
        id: string,
        dto: UpdateSmsProviderDto,
        userId: string
    ): Promise<SmsProvider> {
        const provider = await this.smsProviderModel.findByPk(id);

        if (!provider) {
            throw new NotFoundException(`Provider with ID "${id}" not found`);
        }

        // If marking as primary, unset other primary providers
        if (dto.is_primary === true && !provider.is_primary) {
            await this.smsProviderModel.update(
                { is_primary: false },
                { where: { is_primary: true, id: { [Symbol.for('$ne')]: id } } }
            );
        }

        await provider.update({
            ...dto,
            updated_by: userId
        });

        return provider;
    }

    async deleteProvider(id: string): Promise<boolean> {
        const provider = await this.smsProviderModel.findByPk(id);

        if (!provider) {
            throw new NotFoundException(`Provider with ID "${id}" not found`);
        }

        // Don't allow deleting if it's the only active provider
        const activeProviders = await this.smsProviderModel.count({
            where: { is_active: true }
        });

        if (activeProviders === 1 && provider.is_active) {
            throw new BadRequestException(
                'Cannot delete the only active SMS provider'
            );
        }

        await provider.destroy();
        return true;
    }

    async getProvider(id: string): Promise<SmsProvider> {
        const provider = await this.smsProviderModel.findByPk(id);

        if (!provider) {
            throw new NotFoundException(`Provider with ID "${id}" not found`);
        }

        return provider;
    }

    async getAllProviders(active?: boolean, projectId?: string) {
        const where: any = {};

        if (active !== undefined) {
            where.is_active = active;
        }

        if (projectId) {
            where.project_id = projectId;
        }

        return this.smsProviderModel.findAll({
            where,
            order: [['created_at', 'DESC']]
        });
    }

    async getPrimaryProvider(): Promise<SmsProvider> {
        const provider = await this.smsProviderModel.findOne({
            where: { is_primary: true, is_active: true }
        });

        if (!provider) {
            throw new BadRequestException('No primary SMS provider configured');
        }

        return provider;
    }

    async createSmsLog(
        providerId: string,
        phoneNumber: string,
        message: string,
        userId: string,
        status: SMSStatus = SMSStatus.PENDING,
        externalMessageId?: string,
        responseData?: Record<string, any>,
        errorMessage?: string
    ): Promise<SmsLog> {
        return this.smsLogModel.create({
            provider_id: providerId,
            phone_number: phoneNumber,
            message,
            status,
            external_message_id: externalMessageId,
            response_data: responseData,
            error_message: errorMessage,
            created_by: userId
        });
    }

    async updateSmsLog(
        logId: string,
        status: SMSStatus,
        externalMessageId?: string,
        responseData?: Record<string, any>,
        errorMessage?: string
    ): Promise<SmsLog> {
        const log = await this.smsLogModel.findByPk(logId);

        if (!log) {
            throw new NotFoundException(`SMS log with ID "${logId}" not found`);
        }

        await log.update({
            status,
            external_message_id: externalMessageId || log.external_message_id,
            response_data: responseData || log.response_data,
            error_message: errorMessage || log.error_message
        });

        return log;
    }

    async getSmsLogs(
        providerId?: string,
        status?: string,
        skip = 0,
        take = 10
    ) {
        const where: any = {};

        if (providerId) where.provider_id = providerId;
        if (status) where.status = status;

        const { rows, count } = await this.smsLogModel.findAndCountAll({
            where,
            offset: skip,
            limit: take,
            order: [['created_at', 'DESC']]
        });

        return { data: rows, total: count, skip, take };
    }

    async toggleProviderStatus(
        id: string,
        isActive: boolean,
        userId: string
    ): Promise<SmsProvider> {
        const provider = await this.smsProviderModel.findByPk(id);

        if (!provider) {
            throw new NotFoundException(`Provider with ID "${id}" not found`);
        }

        // If deactivating the primary provider, warn or prevent
        if (!isActive && provider.is_primary) {
            throw new BadRequestException(
                'Cannot deactivate the primary SMS provider. Set another provider as primary first.'
            );
        }

        await provider.update({
            is_active: isActive,
            updated_by: userId
        });

        return provider;
    }

    async setPrimaryProvider(id: string, userId: string): Promise<SmsProvider> {
        const provider = await this.smsProviderModel.findByPk(id);

        if (!provider) {
            throw new NotFoundException(`Provider with ID "${id}" not found`);
        }

        if (!provider.is_active) {
            throw new BadRequestException(
                'Cannot set an inactive provider as primary. Activate it first.'
            );
        }

        // Unset other primary providers
        await this.smsProviderModel.update(
            { is_primary: false },
            { where: { is_primary: true } }
        );

        // Set this provider as primary
        await provider.update({
            is_primary: true,
            updated_by: userId
        });

        return provider;
    }

    async testProvider(
        id: string,
        phoneNumber: string,
        message: string,
        userId: string
    ): Promise<any> {
        // 1. Fetch provider
        const provider = await this.smsProviderModel.findByPk(id);
        if (!provider) {
            throw new NotFoundException(`Provider with ID "${id}" not found`);
        }

        // 2. Validate phone number format (E.164)
        if (!phoneNumber.startsWith('+')) {
            throw new BadRequestException(
                'Recipient phone number must be in E.164 format (e.g., +2547XXXXXXXX).'
            );
        }

        // 3. Create initial SMS log
        const smsLog = await this.createSmsLog(
            provider.id,
            phoneNumber,
            message,
            userId,
            SMSStatus.PENDING
        );

        try {
            // 4. Get gateway
            const gateway = this.smsGatewayFactory.getGateway(
                provider.provider_type
            );

            // 5. Prepare config
            let config: Record<string, any> = provider.additional_config || {};

            if (provider.provider_type === SMSProviderType.TWILIO) {
                config = {
                    ...config,
                    accountSid: provider.account_sid,
                    authToken: provider.auth_token,
                    fromNumber: provider.from_number
                };

                // Validate Twilio config
                if (
                    !config.accountSid ||
                    !config.authToken ||
                    !config.fromNumber
                ) {
                    throw new BadRequestException(
                        'Twilio configuration incomplete. accountSid, authToken, and fromNumber are required.'
                    );
                }
            }
            // ✅ ADD THIS BLOCK
            else if (
                provider.provider_type === SMSProviderType.AFRICAS_TALKING
            ) {
                config = {
                    ...config,
                    apiKey: provider.api_key,
                    username: provider.username,
                    senderId: provider.sender_id
                };

                // Validate Africa's Talking config
                if (!config.apiKey || !config.username) {
                    throw new BadRequestException(
                        "Africa's Talking configuration incomplete. apiKey and username are required."
                    );
                }
            }

            // 6. Send SMS
            const result = await gateway.sendSms(phoneNumber, message, config);

            // 7. Update SMS log as success
            await this.updateSmsLog(
                smsLog.id,
                SMSStatus.SENT,
                result.messageId,
                result.response
            );

            // 8. Activate provider if inactive
            if (!provider.is_active) {
                provider.is_active = true;
                await provider.save();
            }

            return {
                success: true,
                providerId: provider.id,
                phoneNumber,
                message,
                messageId: result.messageId,
                status: SMSStatus.SENT,
                logId: smsLog.id,
                response: result.response
            };
        } catch (error: any) {
            // Update SMS log as failed
            await this.updateSmsLog(
                smsLog.id,
                SMSStatus.FAILED,
                undefined,
                undefined,
                error.message
            );

            throw new BadRequestException(
                `Failed to send SMS: ${error.message}`
            );
        }
    }
    async sendSms(
        phoneNumber: string,
        message: string,
        userId: string,
        providerId?: string
    ): Promise<any> {
        // Get provider (either specified or primary)
        const provider = providerId
            ? await this.getProvider(providerId)
            : await this.getPrimaryProvider();

        if (!provider.is_active) {
            throw new BadRequestException('SMS provider is not active');
        }

        // Create SMS log
        const smsLog = await this.createSmsLog(
            provider.id,
            phoneNumber,
            message,
            userId,
            SMSStatus.PENDING
        );

        try {
            // Get the appropriate SMS gateway
            const gateway = this.smsGatewayFactory.getGateway(
                provider.provider_type
            );

            // ✅ Prepare config based on provider type
            let config: Record<string, any> = provider.additional_config || {};

            if (provider.provider_type === SMSProviderType.TWILIO) {
                config = {
                    ...config,
                    accountSid: provider.account_sid,
                    authToken: provider.auth_token,
                    fromNumber: provider.from_number
                };
            } else if (
                provider.provider_type === SMSProviderType.AFRICAS_TALKING
            ) {
                config = {
                    ...config,
                    apiKey: provider.api_key,
                    username: provider.username,
                    senderId: provider.sender_id
                };
            }

            // Send SMS
            const result = await gateway.sendSms(phoneNumber, message, config);

            // Update SMS log with success
            await this.updateSmsLog(
                smsLog.id,
                SMSStatus.SENT,
                result.messageId,
                result.response
            );

            return {
                success: true,
                messageId: result.messageId,
                logId: smsLog.id,
                status: SMSStatus.SENT
            };
        } catch (error) {
            // Update SMS log with failure
            await this.updateSmsLog(
                smsLog.id,
                SMSStatus.FAILED,
                undefined,
                undefined,
                error.message
            );

            throw error;
        }
    }
}
