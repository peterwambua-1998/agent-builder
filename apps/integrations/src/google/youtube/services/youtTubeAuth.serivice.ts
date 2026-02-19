import { Inject, Injectable, Logger } from '@nestjs/common';
import { OAuth2Client } from 'google-auth-library';
import { google, youtube_v3 } from 'googleapis';
import { firstValueFrom } from 'rxjs';
import { HttpService } from '@nestjs/axios';
import { YoutubeCredentialsService } from './youtube.credentials.service';
import { ClientProxy } from '@nestjs/microservices';
import * as jwt from 'jsonwebtoken';
import { YoutubeCredential } from '../models';
import { AdminCredentialsService } from 'apps/integrations/src/utils/admin-credentials.service';
import { errorMonitor } from 'events';
import { Cron, CronExpression } from '@nestjs/schedule';

@Injectable()
export class YoutubeAuthService {
    private redirecturl: string;
    private slug = 'youtube';

    private readonly logger = new Logger(YoutubeAuthService.name);

    constructor(
        private readonly httpService: HttpService,
        private readonly youtubeCredService: YoutubeCredentialsService,
        @Inject('ADMIN_SERVICE') private readonly adminClient: ClientProxy,
        private readonly adminservice: AdminCredentialsService
    ) { }

    async setRedirectUrlFromAdmin() {
        this.redirecturl = await this.adminservice.getRedirectUriFromAdmin('youtube_self');
        // this.redirecturl = process.env.YOUTUBE_USER_REDIRECT_URL!
    }

    async getOAuthClient(
        clientId: string,
        clientSecret: string,
        accessToken?: string,
        refreshToken?: string
    ): Promise<OAuth2Client> {
        // Fetch redirect URL (either from admin service or environment)
        await this.setRedirectUrlFromAdmin();

        if (!this.redirecturl) {
            throw new Error('Redirect URL is missing');
        }

        // Initialize OAuth client
        const client = new OAuth2Client(
            clientId,
            clientSecret,
            this.redirecturl
        );

        // If tokens are available, attach them
        if (accessToken || refreshToken) {
            client.setCredentials({
                access_token: accessToken ?? undefined,
                refresh_token: refreshToken ?? undefined
            });
        }

        return client;
    }

    async generateAuthUrl(
        userId: string,
        projectId: string,
        clientId: string,
        clientSecret: string
    ): Promise<string> {
        const client = await this.getOAuthClient(clientId, clientSecret);
        return client.generateAuthUrl({
            access_type: 'offline',
            prompt: 'consent',
            scope: [
                'https://www.googleapis.com/auth/youtube.force-ssl',
                'https://www.googleapis.com/auth/youtube.readonly',
                'https://www.googleapis.com/auth/userinfo.email'
            ],
            state: Buffer.from(JSON.stringify({ userId, projectId })).toString(
                'base64url'
            )
        });
    }

    async handleCallback(userId: string, code: string) {
        const cred = await this.youtubeCredService.getUserCredentials({
            userId
        });
        if (!cred) throw new Error('No credential, set Before you try again');

        // Exchange code for tokens
        const tokenResponse = await firstValueFrom(
            this.httpService.post(
                'https://oauth2.googleapis.com/token',
                new URLSearchParams({
                    code,
                    client_id: cred.clientId,
                    client_secret: cred.clientSecret,
                    redirect_uri: this.redirecturl,
                    grant_type: 'authorization_code'
                }),
                {
                    headers: {
                        'Content-Type': 'application/x-www-form-urlencoded'
                    }
                }
            )
        );

        const {
            access_token,
            refresh_token,
            expires_in,
            refresh_token_expires_in,
            id_token
        } = tokenResponse.data;

        // Decode ID token to get user info
        const decoded: any = jwt.decode(id_token);
        const payload = decoded?.payload || decoded;

        const email = payload?.email || 'unknown email';
        const fullName = payload?.name || 'Unknown User';
        //   console.log(tokenResponse.data, { userId })
        // Calculate expiry dates
        const now = new Date();
        const accessTokenExpiry = new Date(Date.now() + expires_in * 1000);
        const refreshTokenExpiry = new Date(
            Date.now() + refresh_token_expires_in * 1000
        );
        // Update DB with tokens, email, and expiry dates

        const result = await this.youtubeCredService.updateTokens(userId, {
            accessToken: access_token,
            refreshToken: refresh_token,
            email,
            accesstokenExpiresAt: accessTokenExpiry,
            refreshtokenExpiresAt: refreshTokenExpiry
        });

        return result;
    }

    async getYouTubeClient(email: string): Promise<youtube_v3.Youtube> {
        const cred = await this.youtubeCredService.getUserCredentials({
            email
        });

        if (!cred) throw new Error('No youtube credential for user');
        const client = await this.getOAuthClient(
            cred.clientId,
            cred.clientSecret,
            cred.accessToken,
            cred.refreshToken
        );
        return google.youtube({ version: 'v3', auth: client });
    }

    // Validate access token based on expiry date
    private validateAccessToken(cred: YoutubeCredential): boolean {
        const now = new Date();
        return cred.accesstokenExpiresAt > now;
    }

    // Refresh access token using refresh token
    private async refreshAccessToken(cred: YoutubeCredential): Promise<string> {
        if (!cred.refreshToken) throw new Error('No refresh token available');

        const client = new OAuth2Client(
            cred.clientId,
            cred.clientSecret,
            this.redirecturl
        );
        client.setCredentials({ refresh_token: cred.refreshToken });

        try {
            const { credentials } = await client.refreshAccessToken();
            const accessToken = credentials.access_token!;
            const expiresIn = credentials.expiry_date
                ? (credentials.expiry_date - Date.now()) / 1000
                : 3600;

            // Update DB with new access token and expiry
            cred.accessToken = accessToken;
            cred.accesstokenExpiresAt = new Date(Date.now() + expiresIn * 1000);
            await cred.save();

            return accessToken;
        } catch (err) {
            throw new Error(`Failed to refresh access token: ${err.message}`);
        }
    }

    // Validate access token and refresh if expired
    private async validateAndRefresh(cred: YoutubeCredential): Promise<string> {
        if (this.validateAccessToken(cred)) {
            return cred.accessToken!;
        }
        return await this.refreshAccessToken(cred);
    }

    // Check status of all YouTube accounts for a user
    async checkStatusOfAllMyAccounts(userId: string) {
        //console.log({ userId }, '444444444444444444444444444')
        const accounts = await YoutubeCredential.findAll({ where: { userId } });

        if (!accounts || accounts.length === 0) {
            return [];
        }

        const results = await Promise.all(
            accounts.map(async (cred) => {
                try {
                    // Validate or refresh token
                    await this.validateAndRefresh(cred);

                    return {
                        id: cred.id,
                        userId: cred.userId,
                        email: cred.email,
                        connected: true,
                        message: 'YouTube account connected successfully',
                        accessTokenExpiresAt: cred.accesstokenExpiresAt
                    };
                } catch (err) {
                    return {
                        id: cred.id,
                        userId: cred.userId,
                        email: cred.email,
                        connected: false,
                        message: err.message || 'YouTube account disconnected'
                    };
                }
            })
        );

        return results;
    }

    @Cron(CronExpression.EVERY_HOUR)
    async refreshExpiredTokensJob() {
        try {
            const accounts = await YoutubeCredential.findAll();

            if (!accounts.length) {
                this.logger.log('No YouTube credentials found to refresh.');
                return;
            }

            for (const cred of accounts) {
                try {
                    const now = new Date();
                    const threshold = new Date(cred.accesstokenExpiresAt);
                    threshold.setMinutes(threshold.getMinutes() - 10); // Refresh 10 mins before expiry

                    if (now >= threshold) {
                        this.logger.log(
                            `Refreshing token for ${cred.email}...`
                        );
                        await this.refreshAccessToken(cred);
                        this.logger.log(
                            `✅ Token refreshed successfully for ${cred.email}`
                        );
                    }
                } catch (err) {
                    this.logger.error(
                        `❌ Failed to refresh token for ${cred.email}: ${err.message}`
                    );
                }
            }
        } catch (err) {
            this.logger.error(`Error in token refresh job: ${err.message}`);
        }
    }
}
