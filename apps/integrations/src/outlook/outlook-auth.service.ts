import { Inject, Injectable } from '@nestjs/common';
import {
    ConfidentialClientApplication,
    AuthorizationCodeRequest,
    AccountInfo
} from '@azure/msal-node';
import { Client } from '@microsoft/microsoft-graph-client';
import { OutlookUser } from './models/outlook-user.model';
import { InjectModel } from '@nestjs/sequelize';
import { ClientProxy } from '@nestjs/microservices';
import { AdminCredentialsService } from '../utils/admin-credentials.service';
import { Cron, CronExpression } from '@nestjs/schedule';

@Injectable()
export class OutlookAuthService {
    private msalClient: ConfidentialClientApplication;
    private redirectUri: any;
    private scopes: string[] = [
        //'offline_access', 'Mail.Read', 'Mail.Send'
    ];
    private client_Id: any;
    private client_Secret: any;

    constructor(
        @InjectModel(OutlookUser)
        private outlookUserModel: typeof OutlookUser,
        @Inject('ADMIN_SERVICE') private readonly adminClient: ClientProxy,
        private readonly adminCredentialsService: AdminCredentialsService
    ) { }

    async getSignInUrl(state?: string): Promise<string> {
        try {
            await this.setCredentialsFromAdmin();
            this.setmsclient();
            const authCodeUrlParameters = {
                scopes: this.scopes,
                redirectUri: this.redirectUri,
                state
            };
            return await this.msalClient.getAuthCodeUrl(authCodeUrlParameters);
        } catch (error) {
            console.error('Error getting sign-in URL:', error);
            throw new Error('Failed to get sign-in URL');
        }
    }

    async exchangeCodeForToken(code: string, userId: string): Promise<string> {
        await this.setCredentialsFromAdmin();
        const tokenRequest: AuthorizationCodeRequest = {
            code,
            scopes: this.scopes,
            redirectUri: this.redirectUri
        };

        const response = await this.msalClient.acquireTokenByCode(tokenRequest);

        if (!response.account) {
            throw new Error('No account returned from MSAL');
        }

        await this.saveUser2Database(
            response.account?.username || 'no email',
            response.account?.name || 'no name',
            response.accessToken,
            userId,
            response.account
        );

        return response.account?.username || 'no email';
    }

    private async getGraphClient(email: string): Promise<Client> {
        if (!email) {
            throw new Error('User is not authenticated. Please log in again.');
        }
        const accessToken = await this.getAccessTokenByEmail(email);

        try {
            return Client.init({
                authProvider: (done) => {
                    done(null, accessToken);
                }
            });
        } catch (error) {
            throw new Error(`Failed to create Graph client: ${error.message}`);
        }
    }

    // ✅ List first 20 emails
    async listEmails(userEmail: string): Promise<any> {
        const client = await this.getGraphClient(userEmail);
        console.log('Fetching emails with access token:');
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
        const client = await this.getGraphClient(userEmail);
        const response = await client.api(`/me/messages/${emailId}`).get();
        return response;
    }

    // ✅ Reply to a specific email
    async replyToEmail(
        emailId: string,
        replyText: string,
        userEmail: string
    ): Promise<void> {
        const client = await this.getGraphClient(userEmail);

        const reply = await client
            .api(`/me/messages/${emailId}/createReply`)
            .post({});

        await client.api(`/me/messages/${emailId}/send`).post({
            body: {
                contentType: 'Text',
                content: replyText
            }
        });
    }

    // ✅ Send a new email
    async sendEmail(
        to: string,
        subject: string,
        bodyText: string,
        userEmail: string
    ): Promise<void> {
        const client = await this.getGraphClient(userEmail);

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

    // ✅ Logout: Clear token and return Microsoft logout URL
    async logout(userEmail: string): Promise<string> {
        await this.deleteUserByEmail(userEmail);
        return `https://login.microsoftonline.com/common/oauth2/v2.0/logout`;
    }

    // save the access token and user info to the database
    private async saveUser2Database(
        email: string,
        fullName: string,
        accessToken: string,
        userId: string,
        accountInfo: AccountInfo
    ): Promise<void> {
        const [user, created] = await this.outlookUserModel.findOrCreate({
            where: { userId },
            defaults: { email, fullName, accessToken, userId, accountInfo }
        });

        if (!created) {
            await user.update({ email, fullName, accessToken, accountInfo });
        }
    }

    // get access token from the database by email
    async getAccessTokenByEmail(email: string): Promise<string> {
        const user = await this.outlookUserModel.findOne({ where: { email } });
        if (!user || !user.accountInfo) {
            throw new Error(
                `User with email ${email} not found or account info missing`
            );
        }

        // Reconstruct AccountInfo from DB
        const account: AccountInfo = user.accountInfo as AccountInfo;

        try {
            // Silent token acquisition (MSAL will refresh access token if needed)
            const result = await this.msalClient.acquireTokenSilent({
                account, // 👈 must be AccountInfo
                scopes: this.scopes
            });

            return result.accessToken;
        } catch (err) {
            console.error(
                `Failed to acquire token silently for ${email}:`,
                err
            );
            throw new Error(`Could not acquire access token for ${email}`);
        }
    }

    // delete user from the database by email
    async deleteUserByEmail(email: string): Promise<void> {
        const user = await this.outlookUserModel.findOne({ where: { email } });
        if (user) {
            await user.destroy();
        } else {
            throw new Error(`User with email ${email} not found`);
        }
    }

    async setCredentialsFromAdmin() {
        console.log('testing............................................................')
        /*const credential =
            await this.adminCredentialsService.getCredentialsFromAdmin(
                'outlook'
            );
        
        this.client_Id = credential.clientId || process.env.OUTLOOK_CLIENT_ID;
        this.client_Secret = credential.clientSecret || process.env.OUTLOOK_CLIENT_SECRET_ID;
        this.redirectUri = credential.redirectUri || process.env.OUTLOOK_REDIRECT_URI;
        this.scopes = credential.scopesAPI || process.env.OUTLOOK_SCOPES;
        */
        this.client_Id = process.env.OUTLOOK_CLIENT_ID;
        this.client_Secret = process.env.OUTLOOK_CLIENT_SECRET_VALUE;
        this.redirectUri = process.env.OUTLOOK_REDIRECT_URI;
        this.scopes = ['offline_access', 'Mail.Read', 'Mail.Send'];
    }

    setmsclient() {
        console.log(this.client_Id, this.client_Secret, this.redirectUri);

        this.msalClient = new ConfidentialClientApplication({
            auth: {
                clientId: this.client_Id,
                clientSecret: this.client_Secret,
                authority: `https://login.microsoftonline.com/common`
            }
        });
    }
}
