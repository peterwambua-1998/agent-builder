import { Injectable } from '@nestjs/common';
import { OutlookAuthService } from './outlook-auth.service';

@Injectable()
export class OutlookMailService {
    constructor(
        // @Inject(forwardRef(() => OutlookAuthService))
        private readonly outlookAuth: OutlookAuthService
    ) {}

    // ✅ List first 20 emails
    async listEmails(userEmail: string): Promise<any> {
        const client =
            await this.outlookAuth.getOutlookAuthClientByUserEmail(userEmail);
        const response = await client
            .api('/me/mailFolders/inbox/messages')
            .top(20)
            .select('id,subject,from,receivedDateTime')
            .orderby('receivedDateTime DESC')
            .get();
        return response.value;
    }

    // ✅ Read a specific email
    async readEmail(emailId: string, userEmail: string): Promise<any> {
        const client =
            await this.outlookAuth.getOutlookAuthClientByUserEmail(userEmail);
        const response = await client.api(`/me/messages/${emailId}`).get();
        return response;
    }

    // ✅ Reply to a specific email
    async replyToEmail(
        emailId: string,
        replyText: string,
        userEmail: string
    ): Promise<void> {
        const client =
            await this.outlookAuth.getOutlookAuthClientByUserEmail(userEmail);

        const reply = await client
            .api(`/me/messages/${emailId}/createReply`)
            .post({});

        await client.api(`/me/messages/${emailId}/reply`).post({
            comment: replyText
        });
    }

    // ✅ Send a new email
    async sendEmail(
        to: string,
        subject: string,
        bodyText: string,
        userEmail: string
    ): Promise<void> {
        const client =
            await this.outlookAuth.getOutlookAuthClientByUserEmail(userEmail);

        const message = {
            message: {
                subject,
                body: {
                    contentType: 'Text',
                    content: bodyText
                },
                toRecipients: [
                    {
                        emailAddress: {
                            address: to
                        }
                    }
                ]
            },
            saveToSentItems: true
        };

        await client.api('/me/sendMail').post(message);
    }
}
