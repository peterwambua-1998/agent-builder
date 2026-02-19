import { Injectable, Inject, forwardRef } from '@nestjs/common';
import { google } from 'googleapis';
import { OAuth2Client } from 'google-auth-library';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom, throttleTime } from 'rxjs';
import { AdminCredentialsService } from '../../utils/admin-credentials.service';
import { GoogleServices } from '../google.services';
import { ClientProxy } from '@nestjs/microservices';
import { GmailService } from '../gmail/services/gmail.service';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { GoogleUser } from '../google.model';
import * as jwt from 'jsonwebtoken';
import { Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';

@Injectable()
export class GoogleAuthNdAuthZ {
    private readonly logger = new Logger(GoogleAuthNdAuthZ.name);
    private scopesAPI: string[] = [
        //'email',
        //'profile',
        // 'https://www.googleapis.com/auth/youtube.force-ssl',
        // 'https://www.googleapis.com/auth/youtube',
        // 'https://www.googleapis.com/auth/drive',
        // 'https://www.googleapis.com/auth/calendar.readonly',
        // 'https://www.googleapis.com/auth/calendar.events.readonly',
        // 'https://www.googleapis.com/auth/business.manage',
        // 'https://www.googleapis.com/auth/gmail.readonly',
        // 'https://www.googleapis.com/auth/gmail.send',
    ];
    private clientId: string;
    private clientSecret: string;
    private redirectUri: string;
    private serviceSlug: string;

    constructor(
        private readonly httpService: HttpService,
        private readonly googleServices: GoogleServices,
        private readonly eventEmitter: EventEmitter2,
        private readonly adminCredentialsService: AdminCredentialsService,
        @Inject('ADMIN_SERVICE') private readonly adminClient: ClientProxy
    ) { }

    async getOAuth2ClientUrl(
        service: string,
        state?: string
    ): Promise<{ url: string }> {
        this.serviceSlug = service;
        const authClient = await this.getAuthClient(service);
        return this.getAuthUrl(authClient, state);
    }

    async getAuthClient(slug?: string): Promise<OAuth2Client> {
        await this.setCredentialsFromAdmin(slug);
        if (!this.clientId || !this.clientSecret || !this.redirectUri) {
            throw new Error('Google OAuth2 client not properly initialized');
        }
        console.log('redirect');
        console.log(this.redirectUri);

        return new OAuth2Client(
            this.clientId,
            this.clientSecret,
            this.redirectUri
        );
    }

    getAuthUrl(authClient: OAuth2Client, state?: string): { url: string } {
        const authorizeUrl = authClient.generateAuthUrl({
            access_type: 'offline',
            scope: this.scopesAPI,
            prompt: 'consent',
            include_granted_scopes: true,
            state
        });
        return { url: authorizeUrl };
    }

    async getAuthClientData(code: string, userId: string, serviceName: string) {
        this.logger.debug(`Processing authentication for user ${userId}`);
        const DEFAULT_REFRESH_TOKEN_LIFETIME = 7 * 24 * 60 * 60; // 7 days in seconds
        // Manual token exchange
        const tokenResponse = await firstValueFrom(
            this.httpService.post(
                'https://oauth2.googleapis.com/token',
                new URLSearchParams({
                    code,
                    client_id: this.clientId,
                    client_secret: this.clientSecret,
                    redirect_uri: this.redirectUri,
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

        this.logger.debug('Token response received from Google OAuth');

        const decoded: any = jwt.decode(id_token);
        const payload = decoded?.payload || decoded;

        const email = payload?.email || 'unknown email';
        const fullName = payload?.name || 'Unknown User';

        console.log({
            email: email || 'unknown email',
            fullName: fullName,
            accessToken: access_token ? '*******' : 'empty',
            refreshToken: refresh_token ? '*******' : 'empty',
            userId,
            serviceName,
            accesstokenExpiresAt: new Date(Date.now() + expires_in * 1000),
            refreshtokenExpiresAt: new Date(
                Date.now() + (refresh_token_expires_in) * 1000
            )
        }, 'Saving Google user to database', tokenResponse.data);
        // Save to DB
        await this.googleServices.addGoogleUser2database({
            email: email || 'unknown email',
            fullName: fullName,
            accessToken: access_token,
            refreshToken: refresh_token || '',
            userId,
            serviceName,
            accesstokenExpiresAt: new Date(Date.now() + (expires_in || 3599) * 1000),
            refreshtokenExpiresAt: new Date(
                Date.now() + (refresh_token_expires_in || DEFAULT_REFRESH_TOKEN_LIFETIME) * 1000
            )
        });

        if (this.serviceSlug === 'gmail') {
            this.logger.log(`Setting up Gmail watch for user ${email}`);
            this.eventEmitter.emit('gmail.watchSet', { email });
        }

        this.logger.log(
            `✅ Successfully authenticated user ${email} for service ${this.serviceSlug}`
        );

        return {
            email,
            fullName
        };
    }

    //  user revoke access token and refresh token
    async revokeUserToken(userId: string, serviceName: string, userEmail?: string): Promise<void> {
        const result = await this.googleServices.findGoogleUserById(
            userId,
            serviceName,
            userEmail
        );
        if (!result) throw new Error('user Not foound');

        this.logger.debug(
            `Revoking tokens for userId: ${userId}, serviceName: ${serviceName}`
        );
        if (result.accessToken) {
            const authClient = await this.getAuthenticatedClient(
                result,
                serviceName
            );
            await Promise.allSettled([
                authClient.revokeToken(result.accessToken),
                authClient.revokeToken(result.refreshToken)
            ]);
            await this.googleServices.deleteGoogleUser(
                result.email,
                serviceName
            );
            this.logger.log(
                `Successfully revoked tokens for user ${result.email}`
            );
        } else {
            this.logger.warn(
                `User not found when attempting to revoke tokens: userId ${userId}, service ${serviceName}`
            );
            throw new Error('User not found');
        }
    }

    async getAuthenticatedClient(
        tokens: {
            accessToken: string;
            refreshToken: string;
        },
        slug?: string
    ): Promise<OAuth2Client> {
        const client = await this.getAuthClient(slug);
        client.setCredentials({
            access_token: tokens.accessToken,
            refresh_token: tokens.refreshToken
        });
        return client;
    }

    async refreshAccessToken(googleUser: GoogleUser): Promise<string> {
        if (!googleUser.refreshToken) {
            this.logger.error(
                `Refresh token missing for user ${googleUser.email}`
            );
            throw new Error('Refresh token is missing');
        }

        const now = new Date();
        if (now > googleUser.refreshtokenExpiresAt) {
            this.logger.error(
                `Refresh token expired for user ${googleUser.email}`
            );
            throw new Error('Refresh token has expired');
        }

        try {
            const oauth2Client = await this.getAuthClient(
                googleUser.serviceName
            );
            oauth2Client.setCredentials({
                refresh_token: googleUser.refreshToken
            });

            this.logger.log(`Refreshing access token for ${googleUser.email}`);

            // ✅ Use refreshToken() explicitly
            const { credentials } = await oauth2Client.refreshAccessToken();

            const { access_token, expiry_date, refresh_token } = credentials;

            if (!access_token || !expiry_date) {
                this.logger.error(
                    `Invalid refresh response from Google for user ${googleUser.email}`
                );
                throw new Error('Invalid refresh response from Google');
            }

            await this.googleServices.updateGoogleUser(
                googleUser.email,
                googleUser.serviceName,
                {
                    accessToken: access_token,
                    accesstokenExpiresAt: new Date(expiry_date),
                    ...(refresh_token && { refreshToken: refresh_token }) // update if Google sent new one
                }
            );

            this.logger.log(
                `Access token refreshed successfully for ${googleUser.email}`
            );
            return access_token;
        } catch (error) {
            this.logger.error(
                `Error refreshing Google access token for ${googleUser.email}:`,
                error
            );
            throw new Error('Failed to refresh Google access token');
        }
    }

    validateAccessToken(googleUser: GoogleUser): boolean {
        const now = new Date();
        if (!googleUser.accesstokenExpiresAt) {
            this.logger.debug(
                `No access token expiration date for user ${googleUser.email}`
            );
            return false;
        }
        const isValid = now < googleUser.accesstokenExpiresAt;
        this.logger.debug(
            `Access token validation for ${googleUser.email}: ${isValid ? 'valid' : 'expired'}`
        );
        return isValid;
    }

    async validateAcesssTokenandRefresh(googleUser: GoogleUser) {
        const isAccessTokenValid = this.validateAccessToken(googleUser);

        if (!isAccessTokenValid) {
            this.logger.log(
                `Access token expired for ${googleUser.email}, refreshing...`
            );
            return await this.refreshAccessToken(googleUser);
        }

        this.logger.debug(`Access token still valid for ${googleUser.email}`);
        return googleUser.accessToken;
    }

    async checkStatusofAllMyAccounts(userId: string, serviceName: string) {
        const allMyAccounts = await this.googleServices.getAllMyAccounts(
            userId,
            serviceName
        );

        if (!allMyAccounts || allMyAccounts.length === 0) {
            return [
                {
                    connected: false,
                    message:
                        'No Google accounts found for this user and service.'
                }
            ];
        }

        const results = await Promise.all(
            allMyAccounts.map(async (googleUser) => {
                try {
                    const status = await this.checkGoogleStatus(
                        googleUser,
                        serviceName
                    );
                    return {
                        email: googleUser.email,
                        connected: status.connected,
                        service: serviceName,
                        message: status.connected
                            ? 'Google account connected successfully'
                            : status.reason || 'Google account disconnected',
                        expiresAt: status.expiresAt ?? null
                    };
                } catch (error) {
                    return {
                        email: googleUser.email,
                        connected: false,
                        service: serviceName,
                        message: 'Failed to verify Google connection',
                        error: error.message
                    };
                }
            })
        );

        return results;
    }

    async checkGoogleStatus(googleUser: GoogleUser, serviceName) {
        // Step 1: Look up user from DB

        try {
            // Step 2: Validate or refresh access token
            await this.validateAcesssTokenandRefresh(googleUser);

            return {
                connected: true,
                email: googleUser.email,
                service: serviceName,
                expiresAt: googleUser.accesstokenExpiresAt
            };
        } catch (error) {
            // Step 4: On refresh failure or revoked token
            await this.googleServices.deleteGoogleUser(
                googleUser.email,
                serviceName
            );
            return { connected: false, reason: error.message };
        }
    }

    @Cron(CronExpression.EVERY_30_MINUTES)
    async autoRenewGoogleAccessTokens() {
        this.logger.log('🔄 Running Google token renewal job...');

        try {
            // 1️⃣ Fetch all Google users from DB
            const allUsers = await this.googleServices.getAllUsersInDb();

            const now = new Date();

            // 2️⃣ Iterate and refresh only if token is expired or about to expire
            for (const user of allUsers) {
                try {
                    const accessTokenValid = this.validateAccessToken(user);

                    // Refresh if invalid or expiring in next 5 minutes
                    const shouldRefresh =
                        !accessTokenValid ||
                        (user.accesstokenExpiresAt &&
                            user.accesstokenExpiresAt.getTime() -
                            now.getTime() <
                            5 * 60 * 1000);

                    if (shouldRefresh) {
                        this.logger.log(
                            `Refreshing access token for ${user.email}`
                        );
                        await this.refreshAccessToken(user);
                    } else {
                        this.logger.debug(
                            `Access token still valid for ${user.email}`
                        );
                    }
                } catch (err) {
                    this.logger.error(
                        `Failed to refresh token for ${user.email}: ${err.message}`
                    );
                }
            }

            this.logger.log(
                `✅ Google token renewal job completed for ${allUsers.length} users`
            );
        } catch (err) {
            this.logger.error('Google token renewal job failed:', err);
        }
    }

    async setCredentialsFromAdmin(slug?: string) {
        this.logger.debug('Fetching Google credentials from admin service...');
        if (!slug && !this.serviceSlug) {
            this.logger.error('Slug cannot be empty when setting credentials');
            throw new Error('Slug cant be empty');
        }
        ///*
        const credentials =
            await this.adminCredentialsService.getCredentialsFromAdmin(
                slug || this.serviceSlug
            );

        if (
            !credentials.redirectUri ||
            !credentials.clientId ||
            !credentials.clientSecret ||
            !credentials.scopesAPI
        ) {
            this.logger.error(
                'Missing Google API credentials from admin service'
            );
            throw new Error('Missing Google API credentials');
        }

        this.clientId = credentials.clientId;
        this.clientSecret = credentials.clientSecret;
        this.redirectUri = credentials.redirectUri;
        this.scopesAPI = [...new Set([...credentials.scopesAPI, 'email'])];
    }
    //*/


    /*
    this.clientId = process.env.GOOGLE_CLIENT_ID!;
    this.clientSecret = process.env.GOOGLE_CLIENT_SECRET!;
    this.redirectUri = process.env.GOOGLE_CALLBACK_URL!;
    this.scopesAPI = [
        // Basic profile info
        'profile',
        'email',
        'https://www.googleapis.com/auth/userinfo.email',

        // YouTube scopes
        'https://www.googleapis.com/auth/youtube.upload',
        'https://www.googleapis.com/auth/youtube.readonly',
        'https://www.googleapis.com/auth/youtube.force-ssl',

        // Gmail scopes
        'https://www.googleapis.com/auth/gmail.readonly',
        'https://www.googleapis.com/auth/gmail.send',
        'https://www.googleapis.com/auth/gmail.modify',

        // Google Sheets scopes
        'https://www.googleapis.com/auth/spreadsheets', // full access (read/write/create)

        // Optional: allows creating new spreadsheets and managing files in Drive
        'https://www.googleapis.com/auth/drive.file', // access to files created/managed by your app
    ];
}
*/
}
