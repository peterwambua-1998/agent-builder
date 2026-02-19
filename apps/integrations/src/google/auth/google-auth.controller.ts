import { Controller, NotFoundException } from '@nestjs/common';
import { Ctx, MessagePattern, Payload } from '@nestjs/microservices';
import { GoogleAuthNdAuthZ } from './google-auth.service';
import { handleRequest } from '../../utils/handle-request';
import { GoogleServices } from '../google.services';
import { auth } from 'telegram/client';

const allowedServices = [
    'gmail',
    'youtube',
    'google_sheets',
    'google'
] as const;
type ServiceName = (typeof allowedServices)[number];

@Controller()
export class GoogleAuthController {
    constructor(
        private readonly google_app: GoogleAuthNdAuthZ,
        private readonly googleServices: GoogleServices
    ) { }


    @MessagePattern('google.checkCredentails.byServiceName')
    async checkGoogleByServiceName(
        @Payload() data: { userId?: string; serviceName?: string }
    ) {
        if (!data.userId) {
            throw new NotFoundException('userId not included in query');
        }
        if (!data.serviceName) {
            throw new NotFoundException('service name not included in query');
        }

        try {
            return {
                success: true,
                credentails: await this.googleServices.findGoogleUserById(
                    data.userId,
                    data.serviceName
                )
            };
        } catch (error) {
            console.log(error);
            return {
                success: false,
                credentials: null
            };
        }
    }

    @MessagePattern('integrations.gmail.generateAuthUrl')
    async gmailAuth(@Payload() payload: { state?: string }) {
        const result = await this.generateAuthUrl('gmail', payload.state);

        return result;
    }

    @MessagePattern('integrations.youtube.generateAuthUrl')
    async youtubeAuth(@Payload() payload: { state?: string }) {
        const result = await this.generateAuthUrl('youtube', payload.state);
        console.log(result, 'youtube auth url');
        return result;
    }

    @MessagePattern('integrations.googleSheets.generateAuthUrl')
    async googleSheetsAuth(@Payload() payload: { state?: string }) {
        return this.generateAuthUrl('google_sheets', payload.state);
    }

    @MessagePattern('integrations.google.generateAuthUrl')
    async googleAuth(@Payload() payload: { state?: string }) {
        return this.generateAuthUrl('google', payload.state);
    }

    // Handle Google Redirect - receive code, return email or error
    @MessagePattern('integrations.google.callback')
    async googleAuthCallback(
        @Payload() data: { code: string; userId: string, slug: string }
    ) {
        const { code, userId, slug } = data;
        const { email } = await this.google_app.getAuthClientData(code, userId, slug);
        console.log(email, 'email from google callback', slug);
        if (!email) {
            throw new Error('Failed to retrieve email from Google');
        }
        return {
            status: 'success',
            email
        };
    }

    @MessagePattern('integrations.google.getAuthClientByUserEmail')
    async getAuthClientByUserId(
        @Payload() data: { userEmail: string; service: ServiceName }
    ) {
        const { userEmail, service } = data;
        const user = await this.googleServices.findGoogleUser(
            userEmail,
            service
        );
        const accessToken =
            await this.google_app.validateAcesssTokenandRefresh(user);
        const authClient = await this.google_app.getAuthenticatedClient(
            {
                accessToken,
                refreshToken: user.refreshToken
            },
            service
        );
        return authClient;
    }

    @MessagePattern('google.status')
    async getGoogleStatus(
        @Payload() data: { userId: string; serviceName: ServiceName }
    ) {
        const { serviceName, userId } = data;
        return await this.google_app.checkStatusofAllMyAccounts(
            userId,
            serviceName
        );
    }

    @MessagePattern('google.revokeUserToken')
    async revokeGoogleUserToken(
        @Payload() data: { userId: string; serviceName: ServiceName, userEmail?: string }
    ) {
        const { serviceName, userId, userEmail } = data;
        await this.google_app.revokeUserToken(userId, serviceName, userEmail);
        return {
            status: 'success',
            message: `Tokens for user ${userId} on service ${serviceName} have been revoked.`
        };
    }

    private async generateAuthUrl(service: string, state?: string) {
        return await handleRequest(
            () => this.google_app.getOAuth2ClientUrl(service, state),
            `Failed to generate ${service} OAuth URL`
        );
    }


}
