import {
    Controller,
    Body,
    Param,
    BadRequestException,
    HttpException,
    HttpStatus,
    Logger
} from '@nestjs/common';
import { GmailService, EmailSummary, GmailWatchService } from './services';
import { UserEmailDto, SendEmailDto } from '../dto/google.dto';
import { MessagePattern, Payload } from '@nestjs/microservices';

@Controller()
export class GmailController {
    private readonly logger = new Logger(GmailController.name);

    constructor(
        private readonly gmailWatchService: GmailWatchService,
        private readonly gmailService: GmailService
    ) {}

    @MessagePattern('gmail.checkCredentails')
    async checkCredentails(@Payload() data: { gmail: string }) {
        return await this.gmailWatchService.checkGmailCredentials(data.gmail);
    }

    @MessagePattern('gmail.emails')
    async getAllEmails(
        @Payload()
        data: {
            userEmail: UserEmailDto;
            label?: string;
            maxResults?: number;
            pageToken?: string;
        }
    ) {
        this.logger.log(`Received data: ${JSON.stringify(data)}`);

        return this.handleRequest(() =>
            this.gmailService.listEmails(
                data.userEmail,
                data.label,
                data.maxResults,
                data.pageToken
            )
        );
    }

    @MessagePattern('gmail.emailById')
    async getOneEmail(
        @Payload() data: { userEmail: UserEmailDto; id: string }
    ) {
        const { userEmail, id } = data;
        this.logger.log(`userEmail: ${JSON.stringify(userEmail)}, id: ${id}`);
        if (!id) throw new BadRequestException('Email ID is required.');
        return this.handleRequest(() =>
            this.gmailService.readEmailById(userEmail, id)
        );
    }

    @MessagePattern('gmail.emailReply')
    async replyToEmail(
        @Payload() data: { userEmail: UserEmailDto; id: string; reply: string }
    ) {
        const { userEmail, id, reply } = data;
        if (!id || !reply)
            throw new BadRequestException(
                'Email ID and reply text are required.'
            );
        return this.handleRequest(() =>
            this.gmailService.replyToEmail(userEmail, id, reply)
        );
    }

    @MessagePattern('gmail.sendEmail')
    async sendEmail(@Payload() dto: SendEmailDto) {
        const { email, to, subject, bodyText } = dto;
        if (!to || !subject || !bodyText) {
            throw new BadRequestException(
                'To, subject, and bodyText are required.'
            );
        }
        return this.handleRequest(() =>
            this.gmailService.sendEmail({ email }, to, subject, bodyText)
        );
    }

    @MessagePattern('gmail.sendEmail.fromBot')
    async sendEmailFromBot(
        @Payload()
        dto: {
            accountEmail: string;
            to: string;
            subject: string;
            bodyText: string;
        }
    ) {
        console.log(dto);
        const { accountEmail, to, subject, bodyText } = dto;
        if (!accountEmail || !to || !subject || !bodyText) {
            throw new BadRequestException(
                'account email, to, subject, and message are required.'
            );
        }
        return await this.gmailService.sendEmailFromBot(
            accountEmail,
            to,
            subject,
            bodyText
        );
    }

    @MessagePattern('gmail.logout')
    async logout(@Payload() data: { userId: string }) {
        if (!data?.userId)
            throw new BadRequestException('User Id is required.');
        return this.handleRequest(() =>
            this.gmailWatchService.logoutGmailUser(data.userId)
        );
    }

    @MessagePattern('gmail.watch.messages')
    async watch(@Payload() data: { message: unknown }) {
        if (!data?.message)
            throw new BadRequestException('Push message is required.');
        return this.handleRequest(() =>
            this.gmailWatchService.receivePushMessage(data.message)
        );
    }

    @MessagePattern('gmail.stop.watch')
    async stopWatch(@Payload() data: UserEmailDto) {
        this.logger.log(`Stopping watch for user`);
        return this.handleRequest(() => this.gmailWatchService.stopWatch(data));
    }

    private async handleRequest<T>(callback: () => Promise<T>): Promise<T> {
        try {
            return await callback();
        } catch (error) {
            if (error instanceof HttpException) {
                throw error;
            }
            this.logger.error('Unhandled error', (error as any)?.stack);
            throw new HttpException(
                'Internal Server Error',
                HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }
}
