import { Injectable, Logger, BadRequestException, InternalServerErrorException, Inject } from '@nestjs/common';
import { SipTrunkService } from './sip-trunk.service';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import twilio = require('twilio');

@Injectable()
export class SmsService {
  private readonly logger = new Logger(SmsService.name);

  constructor(
    private readonly sipTrunkService: SipTrunkService,
    @Inject('INTEGRATIONS_SERVICE') private readonly integrationsClient: ClientProxy,
  ) {}

  async sendSMS(
    userId: string,
    projectId: string,
    to: string,
    message: string,
    providerId?: string, // Optional provider ID
  ): Promise<{ success: boolean; messageSid: string; from: string }> {
    this.logger.log(`📱 Sending SMS — user: ${userId}, project: ${projectId}, to: ${to}`);

    try {
      // Get SMS providers for the project
      const providersResponse = await firstValueFrom(
        this.integrationsClient.send('sms.provider.getAll', {
          active: true,
          projectId: projectId,
        })
      );

      if (!providersResponse.success || !providersResponse.data?.length) {
        this.logger.error('❌ No active SMS providers found');
        throw new BadRequestException('No active SMS providers configured for this project');
      }

      // Filter for Twilio providers only
      const twilioProviders = providersResponse.data.filter(p => p.provider_type === 'twilio');

      if (!twilioProviders.length) {
        this.logger.error('❌ No active Twilio providers found');
        throw new BadRequestException('No active Twilio providers configured for this project');
      }

      // Select provider: use specified ID, or find primary, or use first active
      let selectedProvider;
      if (providerId) {
        selectedProvider = twilioProviders.find(p => p.id === providerId);
        if (!selectedProvider) {
          throw new BadRequestException('Specified Twilio provider not found');
        }
      } else {
        // Find primary provider or use first active one
        selectedProvider = twilioProviders.find(p => p.is_primary) || twilioProviders[0];
      }

      this.logger.log(`🔍 Using SMS Provider: ${selectedProvider.provider_type} (ID: ${selectedProvider.id})`);

      // Validate phone number format
      const cleanTo = to.trim();
      if (!cleanTo.startsWith('+')) {
        this.logger.error(`❌ Invalid phone number format: ${cleanTo}`);
        throw new BadRequestException('Phone number must be in E.164 format (e.g., +1234567890)');
      }

      return await this.sendViaTwilio(selectedProvider, cleanTo, message);

    } catch (error) {
      this.logger.error(`❌ SMS Service Error: ${error.message}`, error.stack);
      
      if (error instanceof BadRequestException) {
        throw error;
      }

      throw new BadRequestException(`Failed to send SMS: ${error.message}`);
    }
  }

  private async sendViaTwilio(
    provider: any,
    to: string,
    message: string,
  ): Promise<{ success: boolean; messageSid: string; from: string }> {
    this.logger.log(`✅ Sending via Twilio — From: ${provider.from_number}, To: ${to}`);

    const accountSid = provider.account_sid;
    const authToken = provider.auth_token;

    if (!accountSid || !authToken) {
      throw new BadRequestException('Twilio credentials (account_sid/auth_token) not configured for this provider');
    }

    if (!provider.from_number) {
      throw new BadRequestException('FROM number not configured for this provider');
    }

    const client = twilio(accountSid, authToken);

    const twilioMessage = await client.messages.create({
      body: message,
      from: provider.from_number,
      to: to,
    });

    this.logger.log(`✅ SMS sent via Twilio — SID: ${twilioMessage.sid}, Status: ${twilioMessage.status}`);

    return {
      success: true,
      messageSid: twilioMessage.sid,
      from: provider.from_number,
    };
  }

  async getSMSHistory(
    userId: string,
    projectId: string,
    limit: number = 50,
  ): Promise<any[]> {
    try {
      // Get SMS providers for the project
      const providersResponse = await firstValueFrom(
        this.integrationsClient.send('sms.provider.getAll', {
          active: true,
          projectId: projectId,
        })
      );

      if (!providersResponse.success || !providersResponse.data?.length) {
        this.logger.warn('No active SMS providers found for SMS history');
        return [];
      }

      // Filter for Twilio providers only
      const twilioProviders = providersResponse.data.filter(p => p.provider_type === 'twilio');

      if (!twilioProviders.length) {
        this.logger.warn('No Twilio providers found for SMS history');
        return [];
      }

      // Get primary provider or first active one
      const provider = twilioProviders.find(p => p.is_primary) || twilioProviders[0];

      const accountSid = provider.account_sid;
      const authToken = provider.auth_token;

      if (!accountSid || !authToken) {
        this.logger.warn('Twilio credentials not configured');
        return [];
      }

      const client = twilio(accountSid, authToken);

      const messages = await client.messages.list({
        from: provider.from_number,
        limit: Math.min(limit, 100),
      });

      return messages.map((msg) => ({
        sid: msg.sid,
        from: msg.from,
        to: msg.to,
        body: msg.body,
        status: msg.status,
        direction: msg.direction,
        errorCode: msg.errorCode,
        errorMessage: msg.errorMessage,
        dateSent: msg.dateSent,
        dateCreated: msg.dateCreated,
        price: msg.price,
        priceUnit: msg.priceUnit,
      }));
    } catch (error) {
      this.logger.error(`❌ Failed to fetch SMS history: ${error.message}`);
      return [];
    }
  }

  async getSMSStatus(
    userId: string,
    projectId: string,
    messageSid: string,
  ): Promise<any> {
    try {
      // Get SMS providers for the project
      const providersResponse = await firstValueFrom(
        this.integrationsClient.send('sms.provider.getAll', {
          active: true,
          projectId: projectId,
        })
      );

      if (!providersResponse.success || !providersResponse.data?.length) {
        throw new BadRequestException('No active SMS providers found');
      }

      // Filter for Twilio providers only
      const twilioProviders = providersResponse.data.filter(p => p.provider_type === 'twilio');

      if (!twilioProviders.length) {
        throw new BadRequestException('No Twilio providers found');
      }

      // Get primary provider or first active one
      const provider = twilioProviders.find(p => p.is_primary) || twilioProviders[0];

      const accountSid = provider.account_sid;
      const authToken = provider.auth_token;

      const client = twilio(accountSid, authToken);
      const message = await client.messages(messageSid).fetch();

      return {
        sid: message.sid,
        status: message.status,
        errorCode: message.errorCode,
        errorMessage: message.errorMessage,
        dateSent: message.dateSent,
      };
    } catch (error) {
      throw new BadRequestException(`Failed to fetch SMS status: ${error.message}`);
    }
  }
}