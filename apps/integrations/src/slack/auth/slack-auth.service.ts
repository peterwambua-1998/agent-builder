// slack-auth.service.ts
import { Inject, Injectable } from '@nestjs/common';
import axios from 'axios';
import { SlackServices } from '../services/slack.services';
import { AuthDto } from '../dto/auth.dto';
import { AdminCredentialsService } from '../../utils/admin-credentials.service';
import { ClientProxy } from '@nestjs/microservices';
import { set } from 'zod';

@Injectable()
export class SlackAuthService {
    private clientId = '';
    private clientSecret = '';
    private redirectUri = '';
    private scope: string[] = [];

    constructor(
        private readonly slackServices: SlackServices,
        private readonly adminCredentialsService: AdminCredentialsService,
        @Inject('ADMIN_SERVICE') private readonly adminClient: ClientProxy
    ) {}

    /**
     * Generates the Slack authentication URL.
     * Redirects users to this URL for Slack login.
     */
    async getAuthUrl(state: string) {
        await this.setCredentialsFromAdmin();
        const scopes = this.scope.join(',');
        return (
            `https://slack.com/oauth/v2/authorize` +
            `?client_id=${this.clientId}` +
            `&scope=${scopes}` +
            `&redirect_uri=${encodeURIComponent(this.redirectUri!)}` +
            `&state=${state}`
        );
    }

    /**
     * Authenticates a Slack user and returns an access token.
     * Used to enable secure API calls on behalf of the user.
     */
    async exchangeCodeForToken(data: AuthDto) {
        const { code, userId } = data;

        const response = await axios.post(
            'https://slack.com/api/oauth.v2.access',
            null,
            {
                params: {
                    client_id: this.clientId,
                    client_secret: this.clientSecret,
                    code,
                    redirect_uri: this.redirectUri
                }
            }
        );

        if (!response.data.ok) {
            throw new Error(
                `Slack OAuth failed: ${JSON.stringify(response.data)}`
            );
        }
        const teamId = response.data.team?.id;
        const teamName = response.data.team?.name;
        const accessToken = response.data.access_token;

        await this.slackServices.saveUser2Database(
            userId,
            accessToken,
            teamId,
            teamName
        );

        return { slackUserId: response.data.authed_user.id };
    }

    /**
     * Revokes a Slack user's access token.
     * Ensures user can no longer access Slack resources via the app.
     */
    async revokeSlackToken(accessToken: string) {
        await axios.post('https://slack.com/api/auth.revoke', null, {
            params: { token: accessToken }
        });
    }

    /**
     * Logs out a user from Slack and revokes their access token.
     * Cleans up user session in the app.
     */
    async logOutSlack(teamName: string) {
        const user = await this.slackServices.getSlackUserByTeamName(teamName);
        if (user) {
            await this.revokeSlackToken(user.accessToken);
            await user.destroy();
            return 'User logged out successfully';
        }
        throw new Error('User not found');
    }

    async checkStatusofAllMYAccounts(userId: string) {
        const accounts = await this.slackServices.findAllMyAccounts(userId);

        if (!accounts || accounts.length === 0) {
            return [
                {
                    connected: false,
                    message: 'No Slack accounts found for this user.'
                }
            ];
        }

        // Validate all tokens concurrently
        const results = await Promise.all(
            accounts.map(async (account) => {
                const status = await this.validateSlackToken(
                    account.accessToken
                );
                return {
                    slackTeam: account.teamName || 'Unknown Team',
                    connected: status.connected,
                    message:
                        status.message ||
                        (status.connected
                            ? 'Connected successfully'
                            : 'Connection failed'),
                    ...(status.team && { team: status.team }),
                    ...(status.user && { slackUser: status.user }),
                    ...(status.error && { error: status.error })
                };
            })
        );

        return results;
    }

    /**
     * Helper: Validate Slack token with Slack API.
     */
    private async validateSlackToken(accessToken: string) {
        try {
            const response = await axios.post(
                'https://slack.com/api/auth.test',
                null,
                {
                    headers: { Authorization: `Bearer ${accessToken}` }
                }
            );

            if (response.data.ok) {
                return {
                    connected: true,
                    team: response.data.team,
                    user: response.data.user,
                    message: 'Slack integration active.'
                };
            }

            return {
                connected: false,
                message: 'Slack token invalid or expired',
                error: response.data.error
            };
        } catch (error: any) {
            return {
                connected: false,
                message: 'Failed to verify Slack connection',
                error: error.message
            };
        }
    }

    /**
     * Sets Slack credentials from the admin service.
     * Required before making any Slack API calls.
     */
    private async setCredentialsFromAdmin() {
        const credentials =
            await this.adminCredentialsService.getCredentialsFromAdmin('slack');
        if (
            !credentials.clientId ||
            !credentials.clientSecret ||
            !credentials.redirectUri ||
            !credentials.scopesAPI
        ) {
            throw new Error('Slack credentials not found');
        }
        this.clientId = credentials.clientId;
        this.clientSecret = credentials.clientSecret;
        this.redirectUri = credentials.redirectUri;
        this.scope = credentials.scopesAPI;

        /*
                this.clientId = process.env.SLACK_CLIENT_ID!;
                this.clientSecret = process.env.SLACK_CLIENT_SECRET!;
                this.redirectUri = process.env.SLACK_REDIRECT_URI!;
                this.scope = ['users:read', 'channels:read', 'chat:write'];
                // Example scopes — customize as needed
        */
    }
}
