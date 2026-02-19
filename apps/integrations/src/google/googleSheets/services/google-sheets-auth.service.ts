import { google, sheets_v4, drive_v3 } from 'googleapis';
import { GoogleAuthNdAuthZ } from '../../auth/google-auth.service';
import { GoogleServices } from '../../google.services';
import {
    Injectable,
    InternalServerErrorException,
    NotFoundException,
    Logger
} from '@nestjs/common';

@Injectable()
export class GoogleSheetsAuthService {
    private readonly logger = new Logger(GoogleSheetsAuthService.name);

    constructor(
        private googleAuthService: GoogleAuthNdAuthZ,
        private googleServices: GoogleServices
    ) {}

    async getSheetsClient(userEmail: string): Promise<sheets_v4.Sheets> {
        try {
            const user = await this.googleServices.findGoogleUser(
                userEmail,
                'google_sheets'
            );
            const accessToken =
                await this.googleAuthService.validateAcesssTokenandRefresh(
                    user
                );
            const tokens = { accessToken, refreshToken: user.refreshToken };
            const authClient =
                await this.googleAuthService.getAuthenticatedClient(
                    tokens,
                    'google_sheets'
                );
            return google.sheets({ version: 'v4', auth: authClient });
        } catch (error) {
            this.logger.error(
                'Failed to initialize Google Sheets client',
                (error as Error)?.stack
            );
            throw new InternalServerErrorException(
                'Failed to initialize Google Sheets client',
                { cause: error as Error }
            );
        }
    }

    async getDriveClient(userEmail: string): Promise<drive_v3.Drive> {
        try {
            const user = await this.googleServices.findGoogleUser(
                userEmail,
                'google_sheets'
            );
            const accessToken =
                await this.googleAuthService.validateAcesssTokenandRefresh(
                    user
                );
            const tokens = { accessToken, refreshToken: user.refreshToken };
            const authClient =
                await this.googleAuthService.getAuthenticatedClient(
                    tokens,
                    'google_sheets'
                );
            return google.drive({ version: 'v3', auth: authClient });
        } catch (error) {
            this.logger.error(
                'Failed to initialize Google Drive client',
                (error as Error)?.stack
            );
            throw new InternalServerErrorException(
                'Failed to initialize Google Drive client',
                { cause: error as Error }
            );
        }
    }

    async deleteGoogleSheetsUser(userId: string): Promise<void> {
        try {
            await this.googleAuthService.revokeUserToken(
                userId,
                'google_sheets'
            );
        } catch (error) {
            throw new NotFoundException(
                `Failed to delete Google Sheets user ${userId}`
            );
        }
    }
}
