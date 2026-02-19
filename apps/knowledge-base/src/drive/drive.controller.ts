import {
    BadRequestException,
    Controller,
    Get,
    Headers,
    Param,
    Post,
    Query,
    Req,
    Res,
    UnauthorizedException,
    UseGuards
} from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { DriveAuthService } from './drive-auth.service';
import { DriveService } from './drive.service';
import { ChannelRenewalService } from './channel-renewal.service';
import { google } from 'googleapis';
import { Response } from 'express';
import { ConfigService } from '@nestjs/config';

@Controller()
export class DriveController {
    constructor(
        private driveAuthService: DriveAuthService,
        private driveService: DriveService,
        private channelRenewalService: ChannelRenewalService,
        private configService: ConfigService
    ) {}

    @Get('authorize/:projectId')
    async authorizeDriveUrl(
        @Param('projectId') projectId: string,
        @Req() req: any
    ) {
        const authUrl = await this.driveAuthService.getAuthUrl(
            projectId,
            req.user.id
        );
        return { authUrl };
    }

    @Get('auth/callback')
    async authorizeDriveCallback(
        @Query('code') code: string,
        @Query('state') state: string,
        @Res() res: Response
    ) {
        if (!code || !state) {
            throw new BadRequestException('Missing required parameters');
        }

        const { tokens, parsedState } =
            await this.driveAuthService.handleCallBack(code, state);

        tokens.expiry_date;

        const { userId, projectId } = parsedState;

        await this.driveAuthService.saveTokens(tokens, userId, projectId);

        const oauth2Client = await this.driveAuthService.getDriveClient(tokens);

        const drive = google.drive({ version: 'v3', auth: oauth2Client });

        const response = await drive.changes.getStartPageToken({});

        await this.driveAuthService.savePageToken(userId, response, projectId);

        res.redirect(
            `${this.configService.get('FRONTEND_URL')}/project/${projectId}/integrations`
        );
    }

    /**
     * Determines if user has authorized drive
     * @param projectId
     * @param req
     * @returns
     */
    @Get('status/:projectId')
    async getToken(@Param('projectId') projectId: string, @Req() req: any) {
        if (!req.user) {
            throw new UnauthorizedException('user not authenticated');
        }

        return this.driveService.getAuthStatus(req.user.id, projectId);
    }

    @Post('revoke/:projectId')
    async revokeDriveAccess(
        @Param('projectId') projectId: string,
        @Req() req: any
    ) {
        return this.driveService.revokeAccess(req.user.id, projectId);
    }

    @Get('files/:projectId')
    // @UseGuards(DriveAuthGuard)
    async listFiles(@Param('projectId') projectId: string, @Req() req: any) {
        return this.driveService.listFiles(req.user.id, projectId, req.tokens);
    }

    @Post('download/:projectId/:fileId')
    // @UseGuards(DriveAuthGuard)
    async downloadFile(
        @Param('projectId') projectId: string,
        @Param('fileId') fileId: string,
        @Req() req: any
    ) {
        return this.driveService.downloadFile(
            fileId,
            projectId,
            req.user.id,
            req.tokens
        );
    }

    @Post('webhook/:projectId')
    async googleDriveWebhook(
        @Headers() headers: any,
        @Param('projectId') projectId: string,
        @Res() res: Response
    ) {
        res.status(200).send('OK');
        await this.driveService.googleDriveWebhook(headers, projectId);
    }

    /**
     * gets tokens or refreshes token used by the api gateway
     */
    @MessagePattern('knowledgeBase.drive.getTokenOrRefresh')
    async getTokenOrRefresh(
        @Payload() payload: { userId: string; projectId: string }
    ) {
        const { userId, projectId } = payload;
        return await this.driveService.getTokenOrRefresh(userId, projectId);
    }

    // Message patterns for API Gateway integration
    @MessagePattern('drive.authorize')
    async authorizeDriveMessage(
        @Payload() payload: { projectId: string; userId: string }
    ) {
        const { projectId, userId } = payload;
        const authUrl = await this.driveAuthService.getAuthUrl(
            projectId,
            userId
        );
        return { authUrl };
    }

    @MessagePattern('drive.status')
    async getDriveStatusMessage(
        @Payload() payload: { projectId: string; userId: string }
    ) {
        const { projectId, userId } = payload;
        return await this.driveService.getAuthStatus(userId, projectId);
    }

    @MessagePattern('drive.revoke')
    async revokeDriveAccessMessage(
        @Payload() payload: { projectId: string; userId: string }
    ) {
        const { projectId, userId } = payload;
        return await this.driveService.revokeAccess(userId, projectId);
    }

    @MessagePattern('drive.files.list')
    async listDriveFilesMessage(
        @Payload() payload: { projectId: string; userId: string; tokens: any }
    ) {
        const { projectId, userId, tokens } = payload;
        return await this.driveService.listFiles(userId, projectId, tokens);
    }

    @MessagePattern('drive.file.download')
    async downloadDriveFileMessage(
        @Payload()
        payload: {
            projectId: string;
            fileId: string;
            userId: string;
            tokens: any;
        }
    ) {
        const { projectId, fileId, userId, tokens } = payload;
        return await this.driveService.downloadFile(
            fileId,
            projectId,
            userId,
            tokens
        );
    }

    @MessagePattern('drive.webhook')
    async handleDriveWebhookMessage(
        @Payload() payload: { projectId: string; headers: any; body: any }
    ) {
        const { projectId, headers } = payload;
        return await this.driveService.googleDriveWebhook(headers, projectId);
    }

    @MessagePattern('drive.renewChannels')
    async renewChannels(@Payload() payload: { userId: string }) {
        return await this.channelRenewalService.manualRenewal();
    }

    @Post('renew-channels/:userId')
    async renewChannelsManual(@Param('userId') userId: string) {
        return await this.channelRenewalService.manualRenewal();
    }
}
