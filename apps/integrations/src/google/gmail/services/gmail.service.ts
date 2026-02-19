import {
    forwardRef,
    Inject,
    Injectable,
    Logger,
    NotFoundException
} from '@nestjs/common';
import { google, gmail_v1 } from 'googleapis';
import { GoogleAuthNdAuthZ } from '../../auth/google-auth.service';
import { GoogleServices } from '../../google.services';
import { UserEmailDto } from '../../dto/google.dto';
import { GmailUser } from '../gmail.model';
import { InjectModel } from '@nestjs/sequelize';
import { ConfigService } from '@nestjs/config';

export interface EmailSummary {
    id: string;
    subject: string;
    from: string;
    date: string;
    snippet: string;
    isUnread: boolean;
}

@Injectable()
export class GmailService {
    private readonly logger = new Logger(GmailService.name);

    constructor(
        @InjectModel(GmailUser)
        private gmailUser: typeof GmailUser,
        private googleAuthService: GoogleAuthNdAuthZ,
        private googleServices: GoogleServices,
        private configService: ConfigService
    ) {}

    async getGmailClient(userEmail: UserEmailDto): Promise<gmail_v1.Gmail> {
        try {
            const email = userEmail.email;
            const user = await this.googleServices.findGoogleUser(
                email,
                'gmail'
            );
            const accessToken =
                await this.googleAuthService.validateAcesssTokenandRefresh(
                    user
                );
            const authClient =
                await this.googleAuthService.getAuthenticatedClient(
                    {
                        accessToken,
                        refreshToken: user.refreshToken
                    },
                    'gmail'
                );
            return google.gmail({ version: 'v1', auth: authClient });
        } catch (error) {
            this.logger.error('Failed to initialize Gmail client', error);
            throw new Error('Failed to initialize Gmail client');
        }
    }

    async getGmailClientForBot(userEmail: string): Promise<gmail_v1.Gmail> {
        try {
            const email = userEmail;
            const user = await this.googleServices.findGoogleUser(
                email,
                'gmail'
            );
            const accessToken =
                await this.googleAuthService.validateAcesssTokenandRefresh(
                    user
                );
            const authClient =
                await this.googleAuthService.getAuthenticatedClient(
                    {
                        accessToken,
                        refreshToken: user.refreshToken
                    },
                    'gmail'
                );
            return google.gmail({ version: 'v1', auth: authClient });
        } catch (error) {
            this.logger.error('Failed to initialize Gmail client', error);
            throw new Error('Failed to initialize Gmail client');
        }
    }

    async listEmails(
        userEmail: UserEmailDto,
        label: string = 'INBOX',
        maxResults = 20,
        pageToken?: string
    ) {
        const gmail = await this.getGmailClient(userEmail);

        try {
            const response = await gmail.users.messages.list({
                userId: 'me',
                labelIds: [label],
                maxResults,
                pageToken // <-- handle pagination here
            });

            const messages = response.data.messages || [];
            const emailSummaries: EmailSummary[] = [];

            for (const msg of messages) {
                const fullMessage = await gmail.users.messages.get({
                    userId: 'me',
                    id: msg.id!,
                    format: 'metadata',
                    metadataHeaders: ['From', 'Subject', 'Date']
                });

                const headers = fullMessage.data.payload?.headers || [];
                const labelIds = fullMessage.data.labelIds || [];
                const isUnread = labelIds.includes('UNREAD');

                emailSummaries.push({
                    id: fullMessage.data.id || '',
                    subject:
                        headers.find((h) => h.name === 'Subject')?.value || '',
                    from: headers.find((h) => h.name === 'From')?.value || '',
                    date: headers.find((h) => h.name === 'Date')?.value || '',
                    snippet: fullMessage.data.snippet || '',
                    isUnread
                });
            }

            // Return both messages and pagination token
            return {
                emails: emailSummaries,
                nextPageToken: response.data.nextPageToken || null
            };
        } catch (error) {
            this.logger.error('Failed to list emails', error);
            throw new Error('Failed to list emails');
        }
    }

    async readEmailById(userEmail: UserEmailDto, messageId: string) {
        const gmail = await this.getGmailClient(userEmail);

        const message = await gmail.users.messages.get({
            userId: 'me',
            id: messageId,
            format: 'full'
        });

        const payload = message.data.payload;
        const headers = payload?.headers || [];

        // Extract the body
        let bodyData = '';
        if (payload?.parts) {
            const part = payload.parts.find((p) => p.mimeType === 'text/plain');
            bodyData = part?.body?.data || '';
        } else {
            bodyData = payload?.body?.data || '';
        }

        const decodedBody = bodyData
            ? Buffer.from(bodyData, 'base64').toString('utf-8')
            : '';

        return {
            id: message.data.id,
            threadId: message.data.threadId,
            subject: headers.find((h) => h.name === 'Subject')?.value || '',
            from: headers.find((h) => h.name === 'From')?.value || '',
            date: headers.find((h) => h.name === 'Date')?.value || '',
            snippet: message.data.snippet,
            body: decodedBody
        };
    }

    async sendEmail(
        userEmail: UserEmailDto,
        to: string,
        subject: string,
        bodyText: string
    ) {
        const gmail = await this.getGmailClient(userEmail);

        const raw = this.buildRawMessage({
            to,
            subject,
            body: bodyText
        });

        try {
            await this.sendRawEmail(gmail, raw);
            return { message: 'Email sent successfully' };
        } catch (error) {
            this.logger.error('Failed to send email', error);
            throw new Error('Failed to send email');
        }
    }

    async sendEmailFromBot(
        accountEmail: string,
        to: string,
        subject: string,
        bodyText: string
    ) {
        console.log(accountEmail);

        try {
            const gmail = await this.getGmailClientForBot(accountEmail);

            const raw = this.buildRawMessage({
                to,
                subject,
                body: bodyText
            });

            await this.sendRawEmail(gmail, raw);

            return { success: true, message: 'Email sent successfully' };
        } catch (error) {
            console.log(error);
            throw new Error('failed to send email');
        }
    }

    async replyToEmail(
        userEmail: UserEmailDto,
        messageId: string,
        replyText: string
    ) {
        const gmail = await this.getGmailClient(userEmail);

        const original = await gmail.users.messages.get({
            userId: 'me',
            id: messageId,
            format: 'metadata'
        });

        const headers = original.data.payload?.headers || [];
        const to = headers.find((h) => h.name === 'From')?.value;
        const subject =
            headers.find((h) => h.name === 'Subject')?.value || 'No Subject';
        const threadId = original.data.threadId;

        if (!to)
            throw new NotFoundException(
                'Recipient not found in original message'
            );

        const raw = this.buildRawMessage({
            to,
            subject: `Re: ${subject}`,
            body: replyText,
            inReplyTo: messageId,
            references: messageId
        });

        if (!threadId) {
            throw new NotFoundException('no threadid foundz');
        }

        await this.sendRawEmail(gmail, raw, threadId);

        return { message: 'Reply sent successfully' };
    }

    private buildRawMessage({
        to,
        subject,
        body,
        inReplyTo,
        references
    }: {
        to: string;
        subject: string;
        body: string;
        inReplyTo?: string;
        references?: string;
    }): string {
        const headers = [
            `To: ${to}`,
            `Subject: ${subject}`,
            'Content-Type: text/plain; charset="UTF-8"',
            'Content-Transfer-Encoding: 7bit'
        ];

        if (inReplyTo) headers.push(`In-Reply-To: ${inReplyTo}`);
        if (references) headers.push(`References: ${references}`);

        const rawMessage = [...headers, '', body].join('\n');

        return Buffer.from(rawMessage)
            .toString('base64')
            .replace(/\+/g, '-')
            .replace(/\//g, '_')
            .replace(/=+$/, '');
    }

    private async sendRawEmail(
        gmail: gmail_v1.Gmail,
        raw: string,
        threadId?: string
    ) {
        await gmail.users.messages.send({
            userId: 'me',
            requestBody: {
                raw,
                ...(threadId && { threadId })
            }
        });
    }
}
