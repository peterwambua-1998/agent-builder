import { Injectable, HttpException, HttpStatus, Inject } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { DiscordService } from '../discord.service';
import { ClientProxy } from '@nestjs/microservices';
import { AdminCredentialsService } from '../../utils/admin-credentials.service';

@Injectable()
export class DiscordAuthService {
    private clientId = '';
    private clientSecret = '';
    private redirectUri = '';
    private scopes: string[];

    constructor(
        private readonly httpService: HttpService,
        private readonly discordService: DiscordService,
        private readonly adminCredentialsService: AdminCredentialsService,
        @Inject('ADMIN_SERVICE') private readonly adminClient: ClientProxy
    ) {}

    async generateAuthUrl(state: string) {
        await this.setCredentials('discord_auth');
        const scope = this.scopes.join('%20');
        const permissions = '8'; // admin
        return `https://discord.com/oauth2/authorize?client_id=${this.clientId}&redirect_uri=${this.redirectUri}&response_type=code&scope=${scope}%20bot&permissions=${permissions}&state=${state}`;
    }

    async handleCallback(code: string, userId: string): Promise<any> {
        if (!this.clientId || !this.clientSecret || !this.redirectUri) {
            throw new HttpException(
                'Authorization information is required',
                HttpStatus.BAD_REQUEST
            );
        }

        const payload = new URLSearchParams({
            client_id: this.clientId,
            client_secret: this.clientSecret,
            grant_type: 'authorization_code',
            code,
            redirect_uri: this.redirectUri
        });

        const tokenResponse = await firstValueFrom(
            this.httpService.post(
                'https://discord.com/api/oauth2/token',
                payload.toString(),
                {
                    headers: {
                        'Content-Type': 'application/x-www-form-urlencoded'
                    }
                }
            )
        ).catch(() => {
            throw new HttpException(
                'Failed to get access token',
                HttpStatus.BAD_REQUEST
            );
        });

        const accessToken = tokenResponse.data.access_token;

        // Get user info
        const userResponse = await this.getUserInfo(accessToken);
        const guildsResponse = await this.getUserGuilds(accessToken);

        await this.discordService.findOrCreateUser(
            userResponse.data.id,
            userResponse.data.username,
            accessToken,
            guildsResponse.data.map((guild) => ({
                guildId: guild.id,
                guildName: guild.name
            })),
            userId
        );

        console.log('User and guilds saved successfully', userResponse);

        return {
            user: userResponse.data,
            discordUserId: userResponse.data.id,
            guilds: guildsResponse.data,
            accessToken
        };
    }

    async getUserGuilds(accessToken: string): Promise<any> {
        try {
            const response = await firstValueFrom(
                this.httpService.get(
                    'https://discord.com/api/users/@me/guilds',
                    {
                        headers: { Authorization: `Bearer ${accessToken}` }
                    }
                )
            );

            return response;
        } catch (error) {
            throw new HttpException(
                'Failed to fetch user guilds',
                HttpStatus.BAD_REQUEST
            );
        }
    }

    async getUserInfo(accessToken: string): Promise<any> {
        try {
            const response = await firstValueFrom(
                this.httpService.get('https://discord.com/api/users/@me', {
                    headers: { Authorization: `Bearer ${accessToken}` }
                })
            );
            return response;
        } catch (error) {
            throw new HttpException(
                'Failed to fetch user info',
                HttpStatus.BAD_REQUEST
            );
        }
    }

    async setCredentials(slug: string): Promise<void> {
        const { clientId, clientSecret, redirectUri, scopesAPI } =
            await this.adminCredentialsService.getDiscordAuthCredentialsFromAdmin(
                slug
            );

        this.clientId = clientId;
        this.clientSecret = clientSecret;
        this.redirectUri = redirectUri;
        this.scopes = scopesAPI;
    }

    async logoutDiscord(username: string) {
        if (!this.clientId || !this.clientSecret) {
            throw new HttpException(
                'Authorization information is required',
                HttpStatus.BAD_REQUEST
            );
        }

        const user = await this.discordService.findUserByUserName(username);
        if (!user) {
            throw new HttpException('User not found', HttpStatus.NOT_FOUND);
        }
        const payload = new URLSearchParams({
            client_id: this.clientId,
            client_secret: this.clientSecret,
            token: user.accessToken // or refreshToken
        });

        try {
            await firstValueFrom(
                this.httpService.post(
                    'https://discord.com/api/oauth2/token/revoke',
                    payload.toString(),
                    {
                        headers: {
                            'Content-Type': 'application/x-www-form-urlencoded'
                        }
                    }
                )
            );

            await user.destroy();

            return { message: 'Disconnected from Discord successfully' };
        } catch (error) {
            throw new HttpException(
                'Failed to revoke Discord token',
                HttpStatus.BAD_REQUEST
            );
        }
    }

    async checkStatusOfAllMyAccounts(userId: string) {
        const myAccounts = await this.discordService.getAllMyAccounts(userId);

        if (!myAccounts || myAccounts.length === 0) {
            return [
                {
                    connected: false,
                    message: 'No Discord accounts found for this user.'
                }
            ];
        }

        const results = await Promise.all(
            myAccounts.map(async (account) => {
                try {
                    // Try validating access token
                    const response = await firstValueFrom(
                        this.httpService.get(
                            'https://discord.com/api/users/@me',
                            {
                                headers: {
                                    Authorization: `Bearer ${account.accessToken}`
                                }
                            }
                        )
                    );

                    if (response && response.data) {
                        return {
                            connected: true,
                            username: response.data.username,
                            discordUserId: response.data.id,
                            guildCount: account.guilds?.length || 0,
                            message: 'Discord account connected successfully'
                        };
                    }

                    return {
                        connected: false,
                        username: account.username,
                        message: 'Invalid response from Discord API'
                    };
                } catch (error) {
                    // Handle expired or revoked tokens
                    let message = 'Failed to verify Discord connection';
                    if (error.response?.status === 401) {
                        message = 'Access token expired or revoked';
                    } else if (error.code === 'ENOTFOUND') {
                        message = 'Network error while checking connection';
                    }

                    return {
                        connected: false,
                        username: account.username,
                        message,
                        error: error.message
                    };
                }
            })
        );

        return results;
    }
}
