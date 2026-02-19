import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OAuth2Client } from 'google-auth-library';
import { google } from 'googleapis';
import { Token } from '../models/token.model';
import { InjectModel } from '@nestjs/sequelize';
import { PageToken } from '../models/pagetoken.model';

@Injectable()
export class DriveAuthService {
    private oauth2Client: OAuth2Client;
    private SCOPES = ['https://www.googleapis.com/auth/drive.readonly'];

    constructor(
        private configService: ConfigService,
        @InjectModel(Token) private token: typeof Token,
        @InjectModel(PageToken) private pageToken: typeof PageToken
    ) {
        this.oauth2Client = new OAuth2Client(
            this.configService.get('GOOGLE_DRIVE_CLIENT_ID'),
            this.configService.get('GOOGLE_DRIVE_CLIENT_SECRET'),
            `${this.configService.get('SERVER_URL')}/api/drive/auth/callback`
        );
    }

    async getAuthUrl(projectId: string, userId: string): Promise<string> {
        try {
            return this.oauth2Client.generateAuthUrl({
                access_type: 'offline',
                scope: this.SCOPES,
                prompt: 'consent',
                state: JSON.stringify({ userId, projectId })
            });
        } catch (error) {
            throw error;
        }
    }

    async handleCallBack(code: string, state: string) {
        try {
            const { tokens } = await this.oauth2Client.getToken(code);

            const parsedState = JSON.parse(state);

            return { tokens, parsedState };
        } catch (error) {
            throw error;
        }
    }

    async saveTokens(tokens: any, userId: string, projectId: string) {
        try {
            const expiryDate = new Date(tokens.expiry_date);

            await this.token.upsert({
                projectId,
                userId,
                accessToken: tokens.access_token,
                refreshToken: tokens.refresh_token,
                expiryDate,
                scope: tokens.scope,
                expiry_date: tokens.expiry_date,
                type: 'drive'
            });

            return expiryDate;
        } catch (error) {
            throw error;
        }
    }

    async getDriveClient(tokens: any) {
        try {
            this.oauth2Client.setCredentials(tokens);
            return this.oauth2Client;
        } catch (error) {
            throw error;
        }
    }
    async savePageToken(userId: string, response: any, projectId: string) {
        try {
            await this.pageToken.findOrCreate({
                where: { userId, projectId },
                defaults: { token: response.data.startPageToken }
            });
        } catch (error) {
            throw error;
        }
    }
}
