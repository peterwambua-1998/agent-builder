import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { gmail_v1 } from 'googleapis';

import { GoogleAuthService } from '../../google-auth.service';
import { UserEmailDto } from '../dto/userEmail.dto';
import * as path from 'path';
import * as fs from 'fs/promises';
import mime from 'mime-types';

@Injectable()
export class GmailService {
    private readonly logger = new Logger(GmailService.name);

    constructor(private readonly authService: GoogleAuthService) {}

    /** Get Gmail client for the authenticated user */
    async getGmailClient(userEmail: UserEmailDto): Promise<gmail_v1.Gmail> {
        try {
            return this.authService.getGmailClientByUserEmail(userEmail.email);
        } catch (error) {
            this.logger.error('Failed to initialize Gmail client', error);
            throw new Error('Failed to initialize Gmail client');
        }
    }

    /** List emails with pagination */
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
                pageToken
            });

            const messages = response.data.messages || [];
            const emailSummaries: any[] = [];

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

            return {
                emails: emailSummaries,
                nextPageToken: response.data.nextPageToken || null
            };
        } catch (error) {
            this.logger.error('Failed to list emails', error);
            throw new Error('Failed to list emails');
        }
    }

    /** Read an email by message ID */
    async readEmailById(userEmail: UserEmailDto, messageId: string) {
        const gmail = await this.getGmailClient(userEmail);

        const message = await gmail.users.messages.get({
            userId: 'me',
            id: messageId,
            format: 'full'
        });

        const payload = message.data.payload;
        const headers = payload?.headers || [];

        // Extract plain text body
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

    /** Send a new email (supports attachments) */
    async sendEmail(
        userEmail: UserEmailDto,
        to: string,
        subject: string,
        bodyText: string,
        attachments?: { filename: string; path: string }[]
    ) {
        console.log('userEmail', userEmail);

        const gmail = await this.getGmailClient(userEmail);

        const raw = await this.buildRawMessage({
            to,
            subject,
            body: bodyText,
            attachments
        });

        try {
            await this.sendRawEmail(gmail, raw);
            return { message: 'Email sent successfully' };
        } catch (error) {
            this.logger.error('Failed to send email', error);
            throw new Error('Failed to send email');
        }
    }

    /** Reply to an existing email (supports attachments) */
    async replyToEmail(
        userEmail: UserEmailDto,
        messageId: string,
        replyText: string,
        attachments?: { filename: string; path: string }[]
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

        const raw = await this.buildRawMessage({
            to,
            subject: `Re: ${subject}`,
            body: replyText,
            inReplyTo: messageId,
            references: messageId,
            attachments
        });

        await this.sendRawEmail(gmail, raw, threadId ?? undefined);

        return { message: 'Reply sent successfully' };
    }

    private async buildRawMessage({
        to,
        subject,
        body,
        inReplyTo,
        references,
        attachments
    }: {
        to: string;
        subject: string;
        body: string;
        inReplyTo?: string;
        references?: string;
        attachments?: { filename: string; path: string }[];
    }): Promise<string> {
        const boundary = 'boundary_' + Date.now();

        // ---- Headers ----
        const headers = [
            `To: ${to}`,
            `Subject: ${subject}`,
            'MIME-Version: 1.0',
            `Content-Type: multipart/mixed; boundary="${boundary}"`
        ];

        if (inReplyTo) headers.push(`In-Reply-To: ${inReplyTo}`);
        if (references) headers.push(`References: ${references}`);

        // ---- Message Parts ----
        const messageParts: string[] = [
            `--${boundary}`,
            'Content-Type: text/plain; charset="UTF-8"',
            'Content-Transfer-Encoding: 7bit',
            '',
            body
        ];

        // ---- Attachments ----
        if (attachments?.length) {
            for (const attachment of attachments) {
                const filePath = path.resolve(attachment.path);
                const filename = attachment.filename || path.basename(filePath);
                const mimeType =
                    mime.lookup(filename) || 'application/octet-stream';

                // Read and encode file content
                const fileBuffer = await fs.readFile(filePath);
                const base64Data = fileBuffer
                    .toString('base64')
                    .replace(/\+/g, '-')
                    .replace(/\//g, '_')
                    .replace(/=+$/, '');

                // Add MIME part for this file
                messageParts.push(
                    `--${boundary}`,
                    `Content-Type: ${mimeType}; name="${filename}"`,
                    'Content-Transfer-Encoding: base64',
                    `Content-Disposition: attachment; filename="${filename}"`,
                    '',
                    base64Data
                );
            }
        }

        // ---- End Boundary ----
        messageParts.push(`--${boundary}--`, '');

        // ---- Combine Headers + Body ----
        const rawMessage = [...headers, '', ...messageParts].join('\n');

        // ---- Gmail API Safe Base64 ----
        return Buffer.from(rawMessage)
            .toString('base64')
            .replace(/\+/g, '-')
            .replace(/\//g, '_')
            .replace(/=+$/, '');
    }

    /** Send the raw email data */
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
