import { forwardRef, Inject, Injectable, Logger } from '@nestjs/common';
import {
    ConfidentialClientApplication,
    AuthorizationCodeRequest,
    AccountInfo
} from '@azure/msal-node';
import { Client } from '@microsoft/microsoft-graph-client';
import { OutlookUser, OutlookSubscriber } from '../models';
import { InjectModel } from '@nestjs/sequelize';
import { ClientProxy } from '@nestjs/microservices';
import { AdminCredentialsService } from '../../utils/admin-credentials.service';
import { ConfigService } from '@nestjs/config';
import { OutlookSubscriptionService } from './outlook-subscription.service';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Cron, CronExpression } from '@nestjs/schedule';
import { redisCache } from './msal-cache.plugin';
import { Op } from 'sequelize';

@Injectable()
export class OutlookAuthService {
    private readonly logger = new Logger(OutlookAuthService.name);
    private msalClient: ConfidentialClientApplication;
    private redirectUri: any;
    private scopes: any[] = [
        //'offline_access', 'Mail.Read', 'Mail.Send'
    ];
    private client_Id: any;
    private client_Secret: any;

    constructor(
        @InjectModel(OutlookUser)
        private outlookUserModel: typeof OutlookUser,
        @Inject('ADMIN_SERVICE') private readonly adminClient: ClientProxy,
        private readonly adminCredentialsService: AdminCredentialsService,
        private readonly eventEmitter: EventEmitter2
    ) { }

    async getSignInUrl(state?: string): Promise<string> {
        this.logger.debug(
            { operation: 'getSignInUrl', state },
            'Starting getSignInUrl'
        );
        await this.setCredentialsFromAdmin();
        this.setmsclient();
        const authCodeUrlParameters = {
            scopes: this.scopes,
            redirectUri: this.redirectUri,
            state
        };
        try {
            const url = await this.msalClient.getAuthCodeUrl(
                authCodeUrlParameters
            );
            this.logger.log(
                { operation: 'getSignInUrl', state, result: 'success' },
                'Generated sign-in URL'
            );
            return url;
        } catch (error) {
            this.logger.error(
                { operation: 'getSignInUrl', state, error: error?.message },
                'Failed to generate sign-in URL'
            );
            throw error;
        }
    }

    async exchangeCodeForToken(code: string, userId: string): Promise<string> {
        this.logger.debug(
            { operation: 'exchangeCodeForToken', userId },
            'Starting token exchange'
        );
        await this.setCredentialsFromAdmin();
        const tokenRequest: AuthorizationCodeRequest = {
            code,
            scopes: this.scopes,
            redirectUri: this.redirectUri
        };
        try {
            const response =
                await this.msalClient.acquireTokenByCode(tokenRequest);
            if (!response.account?.username) {
                throw new Error('No email found in token response');
            }
            const email = response.account.username;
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
            this.eventEmitter.emit('outlook.signIn', {
                email,
                userId
            });
            this.logger.log(
                {
                    operation: 'exchangeCodeForToken',
                    userId,
                    email,
                    result: 'success'
                },
                'Token exchange and user save successful'
            );
            return email;
        } catch (error) {
            this.logger.error(
                {
                    operation: 'exchangeCodeForToken',
                    userId,
                    error: error?.message
                },
                'Token exchange failed'
            );
            throw error;
        }
    }

    async getGraphClient(email: string): Promise<Client> {
        this.logger.debug(
            { operation: 'getGraphClient', email },
            'Attempting to create Graph client'
        );
        if (!email) {
            this.logger.warn(
                { operation: 'getGraphClient', email },
                'No email provided for Graph client'
            );
            throw new Error('User is not authenticated. Please log in again.');
        }
        const accessToken = await this.getAccessTokenByEmail(email);
        try {
            const client = Client.init({
                authProvider: (done) => {
                    done(null, accessToken);
                }
            });
            this.logger.log(
                { operation: 'getGraphClient', email, result: 'success' },
                'Graph client created'
            );
            return client;
        } catch (error) {
            this.logger.error(
                { operation: 'getGraphClient', email, error: error?.message },
                'Failed to create Graph client'
            );
            throw new Error(`Failed to create Graph client: ${error.message}`);
        }
    }

    async deleteUserByEmail(email: string): Promise<void> {
        const user = await this.outlookUserModel.findOne({ where: { email } });
        if (user) {
            await user.destroy();
        } else {
            throw new Error(`User with email ${email} not found`);
        }
    }

    // ✅ Logout: Clear token and return Microsoft logout URL
    async logout(userEmail: string): Promise<string> {
        this.logger.debug(
            { operation: 'logout', userEmail },
            'Attempting logout'
        );
        await this.deleteUserByEmail(userEmail);
        this.eventEmitter.emit('outlook.logout', { userEmail });
        this.logger.log(
            { operation: 'logout', userEmail, result: 'success' },
            'Logout successful'
        );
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
        this.logger.debug(
            { operation: 'saveUser2Database', userId, email },
            'Saving user to database'
        );

        const [user, created] = await this.outlookUserModel.upsert({
            email,
            fullName,
            accessToken,
            userId,
            accountInfo
        });

        this.logger.log(
            {
                operation: 'saveUser2Database',
                userId,
                email,
                action: created ? 'created' : 'updated'
            },
            created ? 'User created in database' : 'User updated in database'
        );
    }

    // get access token from the database by email
    async getAccessTokenByEmail(email: string): Promise<string> {
        try {
            const accounts = await this.msalClient
                .getTokenCache()
                .getAllAccounts();

            const account = accounts.find((acc) => acc.username === email);
            if (!account) {
                throw new Error(
                    'Account not found in MSAL cache. User must sign in again.'
                );
            }

            const result = await this.msalClient.acquireTokenSilent({
                account,
                scopes: this.scopes
            });

            // Update DB whenever a new token is acquired silently
            await this.outlookUserModel.update(
                { accessToken: result.accessToken },
                { where: { email } }
            );

            return result.accessToken;
        } catch (err) {
            this.logger.error(
                `Failed to acquire token silently for ${email}: ${err.message}`
            );
            throw new Error(`Could not acquire access token for ${email}`);
        }
    }

    // delete user from the database by id
    async deleteUserByUserId(userId: string): Promise<void> {
        this.logger.debug(
            { operation: 'deleteUserByUserId', userId },
            'Attempting to delete user'
        );
        const user = await this.outlookUserModel.findOne({ where: { userId } });
        if (user) {
            await user.destroy();
            this.logger.log(
                { operation: 'deleteUserByUserId', userId, result: 'deleted' },
                'User deleted'
            );
        } else {
            this.logger.warn(
                {
                    operation: 'deleteUserByUserId',
                    userId,
                    result: 'not-found'
                },
                'User not found for deletion'
            );
            throw new Error(`User with id ${userId} not found`);
        }
    }

    @Cron(CronExpression.EVERY_30_MINUTES)
    async renewAllAccessTokens() {
        console.log('🔄 Running Outlook token renewal job...');
        await this.setCredentialsFromAdmin();
        this.setmsclient();

        try {
            // 1️⃣ Get all connected Outlook users who haven't updated their token in the last 45 minutes
            const fortyFiveMinutesAgo = new Date(Date.now() - 45 * 60 * 1000);
            const outlookUsers = await this.outlookUserModel.findAll({
                where: {
                    updatedAt: { [Op.lt]: fortyFiveMinutesAgo } // Sequelize condition: last update more than 45 mins ago
                }
            });

            if (!outlookUsers.length) {
                console.log('No tokens require refreshing.');
                return;
            }

            // 2️⃣ Get MSAL accounts from cache
            const accounts = await this.msalClient
                .getTokenCache()
                .getAllAccounts();

            for (const user of outlookUsers) {
                const account = accounts.find((a) => a.username === user.email);
                if (!account) {
                    console.warn(`⚠️ No MSAL account found for ${user.email}.`);
                    continue;
                }

                try {
                    // 3️⃣ Renew silently
                    const result = await this.msalClient.acquireTokenSilent({
                        account,
                        scopes: this.scopes
                    });

                    // 4️⃣ Update only if new token acquired
                    if (result.accessToken) {
                        await this.outlookUserModel.update(
                            { accessToken: result.accessToken },
                            { where: { email: user.email } }
                        );
                        console.log(`✅ Token refreshed for ${user.email}`);
                    }
                } catch (err) {
                    console.error(
                        `❌ Failed to refresh ${user.email}: ${err.message}`
                    );
                }
            }
        } catch (err) {
            console.error('Token renewal job failed:', err);
        }
    }

    async setCredentialsFromAdmin() {
        try {

            const credential =
                await this.adminCredentialsService.getCredentialsFromAdmin(
                    'outlook'
                );

            if (
                !credential?.clientId ||
                !credential?.clientSecret ||
                !credential?.redirectUri
            ) {
                throw new Error(
                    'Invalid or incomplete Outlook credentials received from admin service'
                );
            }
            this.client_Id =
                credential.clientId || process.env.OUTLOOK_CLIENT_ID;
            this.client_Secret =
                credential.clientSecret ||
                process.env.OUTLOOK_CLIENT_SECRET_VALUE;
            this.redirectUri =
                credential.redirectUri || process.env.OUTLOOK_REDIRECT_URI;
            this.scopes = credential.scopesAPI || ['Mail.Read', 'Mail.Send'];

            /*
            this.client_Id = process.env.OUTLOOK_CLIENT_ID;
            this.client_Secret = process.env.OUTLOOK_CLIENT_SECRET_VALUE;
            this.redirectUri = process.env.OUTLOOK_REDIRECT_URI;
            this.scopes = ['Mail.Read', 'Mail.Send'];
            */


            this.logger.debug(
                {
                    operation: 'setCredentialsFromAdmin',
                    source: 'admin-service',
                    result: 'success'
                },
                'Credentials set from admin'
            );
        } catch (error) {
            this.logger.error(
                {
                    operation: 'setCredentialsFromAdmin',
                    source: 'admin-service',
                    error: error?.message
                },
                'Failed to set credentials from admin'
            );
            throw error;
        }
    }

    //list all accounts of user
    async getAllMyAccounts(userId: string) {
        const accounts = await this.outlookUserModel.findAll({
            where: { userId }
        });

        this.logger.log(
            { operation: 'getAllMyAccounts', userId, count: accounts.length },
            `Fetched ${accounts.length} Outlook account(s) for user`
        );

        return accounts;
    }

    async checkOutlookStatus(user: OutlookUser) {
        try {
            // ✅ Optionally, you can validate if the stored access token still works
            const isValid = await this.validateAccessToken(user.accessToken);
            if (!isValid) {
                return {
                    connected: false,
                    message: 'Access token expired, please reconnect Outlook'
                };
            }

            return {
                connected: true,
                email: user.email,
                fullName: user.fullName,
                message: 'Outlook account connected successfully'
            };
        } catch (error) {
            this.logger.error(
                { operation: 'checkOutlookStatus', error: error?.message },
                'Failed to check Outlook status'
            );
            throw new Error(`Failed to check Outlook status: ${error.message}`);
        }
    }

    async checkAllStatusofAllMyAccounts(userId: string) {
        const accounts = await this.getAllMyAccounts(userId);

        if (!accounts || accounts.length === 0) {
            this.logger.warn(
                { operation: 'checkAllStatusofAllMyAccounts', userId },
                'No Outlook accounts found for this user'
            );
            return [
                {
                    connected: false,
                    message: 'No Outlook accounts found for this user.'
                }
            ];
        }

        // Check each account’s connection status concurrently
        const results = await Promise.all(
            accounts.map(async (account) => {
                try {
                    const status = await this.checkOutlookStatus(account);
                    return {
                        email: account.email,
                        fullName: account.fullName,
                        connected: status.connected,
                        message: status.message
                    };
                } catch (error) {
                    this.logger.error(
                        {
                            operation: 'checkAllStatusofAllMyAccounts',
                            account: account.email,
                            error: error.message
                        },
                        'Error checking Outlook account status'
                    );
                    return {
                        email: account.email,
                        connected: false,
                        message: 'Error verifying Outlook connection',
                        error: error.message
                    };
                }
            })
        );

        // Optional: log results
        this.logger.log(
            {
                operation: 'checkAllStatusofAllMyAccounts',
                userId,
                count: results.length
            },
            `Checked connection status for ${results.length} Outlook account(s)`
        );

        return results;
    }

    private async validateAccessToken(accessToken: string): Promise<boolean> {
        try {
            const graphClient = Client.init({
                authProvider: (done) => done(null, accessToken)
            });

            await graphClient.api('/me').get();
            return true;
        } catch (error) {
            if (
                error.statusCode === 401 ||
                error.code === 'InvalidAuthenticationToken'
            ) {
                return false; // token expired or revoked
            }
            this.logger.warn(
                { operation: 'validateAccessToken', error: error.message },
                'Unexpected validation error'
            );
            return false;
        }
    }

    private setmsclient() {
        if (!this.client_Id || !this.client_Secret) {
            throw new Error(
                'MSAL client not initialized: missing client ID or secret'
            );
        }
        this.msalClient = new ConfidentialClientApplication({
            auth: {
                clientId: this.client_Id,
                clientSecret: this.client_Secret,
                authority: `https://login.microsoftonline.com/common`
            },
            cache: {
                cachePlugin: redisCache
            }
        });
    }

    async getOutLookCredentails(userId: string) {
        try {
            return await this.outlookUserModel.findOne({
                where: { userId }
            });
        } catch (error) {
            throw error;
        }
    }
}
