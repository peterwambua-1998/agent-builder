import { Controller, BadRequestException } from '@nestjs/common';
import {
    OutlookAuthService,
    OutlookMailService,
    OutlookSubscriptionService
} from './services';
import { SendOutlookEmailDto } from './dto/send-outlook-email.dto';
import {
    ReplyEmailDto,
    ReadEmailDto,
    UserEmailDto
} from './dto/reply-email.dto';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { handleRequest } from '../utils/handle-request';
import { OutlookWebhookPayloadDto } from './dto/outlook-webhook-notification.dto';

@Controller()
export class OutlookAuthController {
    constructor(
        private readonly outlookMail: OutlookMailService,
        private readonly outlookSub: OutlookSubscriptionService,
        private readonly outlookAuthService: OutlookAuthService
    ) {}

    @MessagePattern('outlook.signin')
    signIn(@Payload() data: { state?: string }) {
        return handleRequest(
            () => this.outlookAuthService.getSignInUrl(data?.state),
            'Failed to generate sign-in URL'
        );
    }

    @MessagePattern('outlook.status')
    async getOutlookStatus(@Payload() data: { userId: string }) {
        const { userId } = data;
        return await this.outlookAuthService.checkAllStatusofAllMyAccounts(
            userId
        );
    }

    @MessagePattern('outlook.redirect')
    async callback(@Payload() data: { code: string; userId: string }) {
        const authCode = data.code;
        const userId = data.userId;
        console.log('Received code:', authCode);
        if (!authCode) {
            throw new BadRequestException('Missing authorization code');
        }
        return await this.outlookAuthService.exchangeCodeForToken(
            authCode,
            userId
        );
    }

    @MessagePattern('outlook.emails')
    async getEmails(@Payload() data: { email }) {
        return handleRequest(
            () => this.outlookMail.listEmails(data.email),
            'Failed to list emails'
        );
    }

    @MessagePattern('outlook.emailId')
    async readEmail(@Payload() data: ReadEmailDto) {
        const { id, userEmail } = data;
        return handleRequest(
            () => this.outlookMail.readEmail(id, userEmail),
            `Failed to read email with ID: ${id}`
        );
    }

    @MessagePattern('outlook.emailReply')
    async replyEmail(@Payload() data: ReplyEmailDto) {
        const { id, message, userEmail } = data;

        return handleRequest(
            () => this.outlookMail.replyToEmail(id, message, userEmail),
            `Failed to reply to email with ID: ${id}`
        );
    }

    @MessagePattern('outlook.getAllMyAccounts')
    async getMyAccounts(@Payload() data: { userId: string }) {
        const accounts = await this.outlookAuthService.getAllMyAccounts(
            data.userId
        );

        return accounts;
    }

    @MessagePattern('outlook.sendEmail')
    async sendEmail(@Payload() dto: SendOutlookEmailDto) {
        const { userEmail, to, subject, body } = dto;

        return handleRequest(
            () => this.outlookMail.sendEmail(to, subject, body, userEmail),
            'Failed to send email'
        );
    }

    @MessagePattern('outlook.getGraphclient')
    async getOutlookClient(@Payload() data: { userEmail: string }) {
        return await this.outlookAuthService.getGraphClient(data.userEmail);
    }

    @MessagePattern('outlook.logout')
    async logout(@Payload() data: { userEmail: string }) {
        console.log('userId', data);
        return handleRequest(
            () => this.outlookAuthService.logout(data.userEmail),
            'Failed to log out'
        );
    }

    @MessagePattern('outlook.webhook.notification')
    async webhookNotification(@Payload() data: OutlookWebhookPayloadDto) {
        return handleRequest(
            () => this.outlookSub.handleWebHookNotification(data),
            'Failed to process webhook notification'
        );
    }

    @MessagePattern('outlook.revoke.subscription')
    async revokeSubscription(@Payload() data: { email: string }) {
        return handleRequest(
            () => this.outlookSub.revokeSubscription(data.email),
            'Failed to revoke subscription'
        );
    }

    @MessagePattern('outlook.revoke.byUserId')
    async revokeByUserId(@Payload() data: { userId: string }) {
        return handleRequest(
            () => this.outlookSub.revokeSubByUserId(data.userId),
            'Failed to revoke subscription by user ID'
        );
    }
}
