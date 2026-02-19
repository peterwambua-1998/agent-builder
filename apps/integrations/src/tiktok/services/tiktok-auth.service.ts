import {
    Injectable,
    Logger,
    UnauthorizedException,
    InternalServerErrorException,
    Inject
} from '@nestjs/common';
import axios from 'axios';
import * as qs from 'qs';
import { TikTokUserService } from './tiktok-user.service';
import { AdminCredentialsService } from '../../utils/admin-credentials.service';
import { ClientProxy } from '@nestjs/microservices';
import { TikTokUser } from '../models';

export interface TikTokAuthToken {
    access_token: string;
    refresh_token: string;
    expires_in: number;
    open_id: string;
    refresh_expires_in: number;
}

@Injectable()
export class TikTokAuthService {
    private logger = new Logger(TikTokAuthService.name);
    private clientId;
    private clientSecret;
    private redirectUri;
    private scopes: string[] = [
        // 'user.info.basic',
        // 'video.list',
        // 'video.upload',
        // 'video.publish'
    ];
    private slug = 'tiktok';

    constructor(
        private readonly tikTokUserService: TikTokUserService,
        private readonly adminCredentialsService: AdminCredentialsService,
        @Inject('ADMIN_SERVICE') private readonly adminClient: ClientProxy
    ) {}

    /**
     * Initiates TikTok OAuth flow by generating the authorization URL.
     */
    async getAuthUrl(state?: string): Promise<string> {
        await this.setCredentialsFromAdmin();
        const params = [
            `client_key=${this.clientId}`,
            `response_type=code`,
            `scope=${this.scopes.join(',')}`,
            `redirect_uri=${encodeURIComponent(this.redirectUri)}`,
            state ? `state=${state}` : null
        ]
            .filter(Boolean)
            .join('&');
        return `https://www.tiktok.com/v2/auth/authorize?${params}`;
    }

    /**
     * Exchanges authorization code for TikTok access and refresh tokens.
     */
    async exchangeCodeForToken(
        code: string,
        userId: string
    ): Promise<TikTokAuthToken> {
        console.log(
            'Exchanging code for token with code:',
            code,
            this.clientId,
            this.clientSecret,
            this.redirectUri
        );
        try {
            const response = await axios.post(
                'https://open.tiktokapis.com/v2/oauth/token/',
                qs.stringify({
                    client_key: this.clientId,
                    client_secret: this.clientSecret,
                    code,
                    grant_type: 'authorization_code',
                    redirect_uri: this.redirectUri
                }),
                {
                    headers: {
                        'Content-Type': 'application/x-www-form-urlencoded'
                    }
                }
            );
            console.log('TikTok token response:', response.data);
            if (!response.data.access_token) {
                throw new InternalServerErrorException(
                    'Invalid TikTok token response'
                );
            }
            this.logger.log(
                {
                    operation: 'exchangeCodeForToken',
                    open_id: response.data.open_id
                },
                'Token exchange successful'
            );

            await this.tikTokUserService.createOrUpdateUser({
                userId,
                accessToken: response.data.access_token,
                refreshToken: response.data.refresh_token,
                accessTokenExpiry: response.data.expires_in,
                refreshTokenExpiry: response.data.refresh_expires_in
            });
            return response.data as TikTokAuthToken;
        } catch (error: any) {
            this.logger.error(
                { operation: 'exchangeCodeForToken', error: error?.message },
                'Token exchange failed'
            );
            if (error.response?.status === 401) {
                throw new UnauthorizedException('TikTok authorization failed');
            }
            throw new InternalServerErrorException(
                'Failed to exchange TikTok code for token',
                { cause: error }
            );
        }
    }

    async refreshUserTokenAndSave(
        tiktokUser: TikTokUser
    ): Promise<TikTokAuthToken> {
        const displayName = tiktokUser.displayName;

        if (!tiktokUser || !tiktokUser.refreshToken) {
            this.logger.warn(
                { operation: 'refreshUserToken', displayName },
                'No refresh token found for user'
            );
            throw new UnauthorizedException(
                'No refresh token found. Please log in again.'
            );
        }

        // expiry is in seconds, convert to ms
        const expiryTime = tiktokUser.refreshTokenExpiry * 1000;

        if (Date.now() >= expiryTime) {
            this.logger.warn(
                { operation: 'refreshUserToken', displayName },
                'Refresh token has expired'
            );
            throw new UnauthorizedException(
                'Refresh token has expired. Please log in again.'
            );
        }

        // Call your token refresh endpoint/service
        const userData = await this.refreshToken(tiktokUser.refreshToken);

        // ✅ Correct call to update user
        await this.tikTokUserService.updateUserByDisplayName(displayName, {
            accessToken: userData.access_token,
            refreshToken: userData.refresh_token,
            accessTokenExpiry: userData.expires_in,
            refreshTokenExpiry: userData.refresh_expires_in
        });

        return userData;
    }

    /**
     * Refreshes TikTok access token using the refresh token.
     */
    async refreshToken(refreshToken: string): Promise<TikTokAuthToken> {
        try {
            const response = await axios.post(
                'https://open.tiktokapis.com/v2/oauth/token/',
                qs.stringify({
                    client_key: this.clientId,
                    client_secret: this.clientSecret,
                    refresh_token: refreshToken,
                    grant_type: 'refresh_token'
                }),
                {
                    headers: {
                        'Content-Type': 'application/x-www-form-urlencoded'
                    }
                }
            );
            if (!response.data || !response.data.access_token) {
                throw new InternalServerErrorException(
                    'Invalid TikTok refresh response'
                );
            }
            this.logger.log(
                { operation: 'refreshToken', open_id: response.data.open_id },
                'Token refresh successful'
            );
            return response.data as TikTokAuthToken;
        } catch (error: any) {
            this.logger.error(
                { operation: 'refreshToken', error: error?.message },
                'Token refresh failed'
            );
            throw new InternalServerErrorException(
                'Failed to refresh TikTok token',
                { cause: error }
            );
        }
    }

    async logout(displayName: string): Promise<string> {
        const user =
            await this.tikTokUserService.getUserDisplayName(displayName);
        if (!user || !user.accessToken) {
            this.logger.warn(
                { operation: 'logout', displayName },
                'No user or access token found'
            );
            throw new UnauthorizedException('No user or access token found');
        }
        await this.revokeToken(user.accessToken);
        await this.tikTokUserService.deleteUser(displayName);
        this.logger.log(
            { operation: 'logout', displayName },
            'User logged out and tokens revoked'
        );
        return 'User logged out successfully';
    }

    /**
     * Revokes TikTok access token.
     */

    async revokeToken(accessToken: string): Promise<void> {
        try {
            await axios.post(
                'https://open.tiktokapis.com/v2/oauth/revoke/',
                qs.stringify({
                    client_key: this.clientId,
                    access_token: accessToken
                }),
                {
                    headers: {
                        'Content-Type': 'application/x-www-form-urlencoded'
                    }
                }
            );
            this.logger.log(
                { operation: 'revokeToken' },
                'Token revocation successful'
            );
        } catch (error: any) {
            this.logger.error(
                { operation: 'revokeToken', error: error?.message },
                'Token revocation failed'
            );
            throw new InternalServerErrorException(
                'Failed to revoke TikTok token',
                { cause: error }
            );
        }
    }

    async getValidAccessToken(user: TikTokUser): Promise<string> {
        const displayName = user.displayName;
        const now = Date.now();
        if (!user || !user.accessToken) {
            this.logger.warn(
                { operation: 'getValidAccessToken', displayName },
                'No user or access token found'
            );
            throw new UnauthorizedException('No user or access token found');
        }

        if (now < user.accessTokenExpiry) {
            return user.accessToken;
        }

        const token = await this.refreshUserTokenAndSave(user);
        return token.access_token;
    }
    /**
     * Checks if a single TikTok user integration is still valid.
     */
    async checkIntegrationStatus(tiktokUser: TikTokUser): Promise<{
        connected: boolean;
        message: string;
        openId?: string;
        displayName?: string;
    }> {
        const displayName = tiktokUser.displayName;

        try {
            // Try to get a valid token (this refreshes if expired)
            await this.getValidAccessToken(tiktokUser);

            return {
                connected: true,
                message: 'TikTok account connected and valid.',
                openId: tiktokUser.tiktokOpenId,
                displayName
            };
        } catch (error: any) {
            this.logger.error(
                {
                    operation: 'checkIntegrationStatus',
                    error: error.message,
                    displayName
                },
                'Failed to check integration status'
            );

            return {
                connected: false,
                message: 'TikTok token invalid or refresh failed.',
                openId: tiktokUser.tiktokOpenId,
                displayName
            };
        }
    }

    /**
     * Checks the integration status of all TikTok accounts belonging to a user.
     */
    async checkConnectionStatusOfAllAccounts(userId: string): Promise<
        Array<{
            displayName: string;
            openId: string;
            connected: boolean;
            message: string;
        }>
    > {
        // 1️⃣ Fetch all accounts for this user
        const allAccounts =
            await this.tikTokUserService.getAllUserAccounts(userId);

        if (!allAccounts || allAccounts.length === 0) {
            return [];
        }

        // 2️⃣ Check status for each account concurrently
        const results = await Promise.all(
            allAccounts.map(async (account) => {
                const status = await this.checkIntegrationStatus(account);
                return {
                    displayName: account.displayName,
                    openId: account.tiktokOpenId,
                    connected: status.connected,
                    message: status.message
                };
            })
        );

        return results;
    }

    async setCredentialsFromAdmin(): Promise<void> {
        const credentials =
            await this.adminCredentialsService.getCredentialsFromAdmin(
                this.slug
            );
        console.log('Fetched Tiktok credentials:', credentials);
        if (
            !credentials.redirectUri ||
            !credentials.clientId ||
            !credentials.clientSecret ||
            !credentials.scopesAPI
        ) {
            throw new Error('Missing Tiktok API credentials');
        }
        this.clientId = credentials.clientId;
        this.clientSecret = credentials.clientSecret;
        this.redirectUri = credentials.redirectUri;
        this.scopes = credentials.scopesAPI;

        /*
                this.clientId = process.env.TIKTOK_CLIENT_ID;
                this.clientSecret = process.env.TIKTOK_CLIENT_SECRET;
                this.redirectUri = process.env.TIKTOK_REDIRECT_URI;
        
                // ✅ Define the scopes your app requires (adjust as needed)
                this.scopes = [
                    'user.info.basic',
                    'video.list',
                    'video.upload',
                ];*/
    }
}
