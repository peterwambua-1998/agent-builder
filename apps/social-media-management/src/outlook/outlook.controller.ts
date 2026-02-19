import { Controller, HttpException, Logger } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { OutlookMailService } from './services';
import { ReadEmailDto, ReplyEmailDto } from './dto/reply-email.dto';
import { SendOutlookEmailDto } from './dto/send-outlook-email.dto';

@Controller()
export class OutlookMailController {
    private readonly logger = new Logger(OutlookMailController.name);

    constructor(private readonly outlookMail: OutlookMailService) {}

    @MessagePattern('outlook.emails')
    async getEmails(@Payload() { email }: { email: string }) {
        return this.handleRequest(
            () => this.outlookMail.listEmails(email),
            'Failed to list emails'
        );
    }

    @MessagePattern('outlook.emailId')
    async readEmail(@Payload() data: ReadEmailDto) {
        return this.handleRequest(
            () => this.outlookMail.readEmail(data.id, data.userEmail),
            `Failed to read email with ID: ${data.id}`
        );
    }

    @MessagePattern('outlook.emailReply')
    async replyEmail(@Payload() data: ReplyEmailDto) {
        return this.handleRequest(
            () =>
                this.outlookMail.replyToEmail(
                    data.id,
                    data.message,
                    data.userEmail
                ),
            `Failed to reply to email with ID: ${data.id}`
        );
    }

    @MessagePattern('outlook.sendEmail')
    async sendEmail(@Payload() dto: SendOutlookEmailDto) {
        return this.handleRequest(
            () =>
                this.outlookMail.sendEmail(
                    dto.to,
                    dto.subject,
                    dto.body,
                    dto.userEmail
                ),
            'Failed to send email'
        );
    }

    private async handleRequest<T>(
        fn: () => Promise<T>,
        errorMsg: string,
        statusCode = 400
    ): Promise<T> {
        try {
            return await fn();
        } catch (err: any) {
            this.logger.error(
                `${errorMsg}: ${err?.message ?? JSON.stringify(err)}`,
                err?.stack
            );
            throw new HttpException(errorMsg, statusCode);
        }
    }
}
