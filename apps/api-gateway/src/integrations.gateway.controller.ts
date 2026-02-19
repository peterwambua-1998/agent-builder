import {
    Controller,
    Get,
    Post,
    Delete,
    Body,
    Param,
    Query,
    Inject,
    UseGuards,
    Res,
    Headers,
    Req,
    UnauthorizedException,
    Put,
    BadRequestException,
    UseInterceptors,
    UploadedFile,
    InternalServerErrorException
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { defaultIfEmpty, firstValueFrom } from 'rxjs';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { DriveAuthGuard } from './guards/drive-auth.guard';
import { UserId } from './decorators/user.decorator';
import { Response, Request } from 'express';
import { SendEmailDto } from './dto/project.dto';
import { Public } from './decorators/user.decorator';
import { Throttle } from '@nestjs/throttler';
import { FileInterceptor } from '@nestjs/platform-express';

@Controller('integrations')
// @UseGuards(JwtAuthGuard)
export class IntegrationsGatewayController {
    private readonly baseUrl: string;

    constructor(
        @Inject('INTEGRATIONS_SERVICE') private integrationsClient: ClientProxy
    ) {
        this.baseUrl =
            process.env.FRONTEND_BASE_URL ?? 'https://dev.kodensolutions.com';
    }



    // check credentials for google using service name
    @Get('googe/check-credentails')
    async checkGoogleCredentailsByServiceName(
        @Query('userId') userId?: string,
        @Query('serviceName') serviceName?: string
    ) {
        return firstValueFrom(
            this.integrationsClient.send(
                'google.checkCredentails.byServiceName',
                {
                    userId,
                    serviceName
                }
            )
        );
    }

    // Google Integration Routes
    @Get('google/auth-url')
    async generateGoogleAuthUrl(@Query('state') state?: string) {
        return firstValueFrom(
            this.integrationsClient.send(
                'integrations.google.generateAuthUrl',
                { state }
            )
        );
    }

    //logout
    @Delete('google/logout')
    async deleteGoogleUser(
        @Query('userId') userId: string,
        @Query('serviceName') serviceName: string,
        @Query('userEmail') userEmail?: string
    ) {
        console.log('Received userEmail:', userEmail);

        return firstValueFrom(
            this.integrationsClient.send('google.revokeUserToken', {
                userId,
                serviceName,
                userEmail
            })
        );
    }


    @Get('gmail/auth-url')
    @Throttle({ default: { limit: 3, ttl: 60000 } })
    async generateGmailAuthUrl(@Query('state') state?: string) {
        return firstValueFrom(
            this.integrationsClient.send('integrations.gmail.generateAuthUrl', {
                state
            })
        );
    }

    @Get('youtube/auth-url')
    async generateYoutubeAuthUrl(@Query('state') state?: string) {
        return firstValueFrom(
            this.integrationsClient.send(
                'integrations.youtube.generateAuthUrl',
                { state }
            )
        );
    }

    @Get('google_sheets/auth-url')
    async generateGoogleSheetsAuthUrl(@Query('state') state?: string) {
        return firstValueFrom(
            this.integrationsClient.send(
                'integrations.googleSheets.generateAuthUrl',
                { state }
            )
        );
    }

    @Delete('gmail/logout')
    async deleteGmailUser(@Query('userEmail') userEmail: string) {
        return firstValueFrom(
            this.integrationsClient.send('gmail.logout', { userEmail })
        );
    }

    @Delete('youtube/logout')
    async deleteYoutubeUser(@Query('userEmail') userEmail: string) {
        return firstValueFrom(
            this.integrationsClient.send('youtube.deleteUser', userEmail)
        );
    }

    @Delete('google_sheets/logout')
    async deleteSheetsUser(@Query('userId') userId: string) {
        return firstValueFrom(
            this.integrationsClient.send('sheets.logoutUser', { userId })
        );
    }

    @Public()
    @Get('google/callback/')
    async googleCallback(
        @Query('code') code: string,
        @Query('state') state: string,
        @Query('scope') scope: string,
        @Query('error') error: string,
        @Res() res: Response
    ) {
        // Step 1: Decode and validate state
        let decodedState: { projectId: string; userId: string; slug: string };
        try {
            decodedState = JSON.parse(
                Buffer.from(state, 'base64url').toString()
            );
        } catch (e) {
            console.error('Failed to decode state:', e);
            return res.redirect(
                `${this.baseUrl}/integrations?status=error&slug=invalid_state`
            );
        }

        const { projectId, userId, slug } = decodedState;

        // Step 2: Handle OAuth error from Google
        if (error) {
            console.error('Google OAuth error:', error);
            return res.redirect(
                this.buildRedirectUrl(projectId, slug, 'error')
            );
        }

        try {
            // Step 3: Forward to microservice
            const result = await firstValueFrom(
                this.integrationsClient.send('integrations.google.callback', {
                    code,
                    state,
                    scope,
                    userId,
                    slug
                })
            );

            //console.log('Google login success:', result);
            return res.redirect(
                this.buildRedirectUrl(projectId, slug, 'success')
            );
        } catch (err: any) {
            console.error('Internal error during Google login:', err);
            return res.redirect(
                this.buildRedirectUrl(projectId, slug, 'error')
            );
        }
    }

    private buildRedirectUrl(
        projectId: string,
        slug: string,
        status: 'success' | 'error'
    ): string {
        return `${this.baseUrl}/project/${projectId}/integrations?status=${status}&slug=${slug}`;
    }

    @Get('google/checkStatus')
    async getGoogleStatus(
        @Query('userId') userId: string,
        @Query('serviceName') serviceName: string
    ) {
        return firstValueFrom(
            this.integrationsClient.send('google.status', {
                userId,
                serviceName
            })
        );
    }

    @Get('google/tokens/:projectId')
    async getGoogleTokens(
        @Param('projectId') projectId: string,
        @Query('type') type: string,
        @UserId() userId: string
    ) {
        return firstValueFrom(
            this.integrationsClient.send('integrations.google.getTokens', {
                userId,
                projectId,
                type
            })
        );
    }

    @Get('google/token/:projectId/:type')
    async getValidGoogleToken(
        @Param('projectId') projectId: string,
        @Param('type') type: string,
        @UserId() userId: string
    ) {
        return firstValueFrom(
            this.integrationsClient.send('integrations.google.getValidToken', {
                userId,
                projectId,
                type
            })
        );
    }

    @Post('google/refresh/:tokenId')
    async refreshGoogleToken(@Param('tokenId') tokenId: string) {
        return firstValueFrom(
            this.integrationsClient.send('integrations.google.refreshToken', {
                tokenId
            })
        );
    }

    @Delete('google/tokens/:projectId')
    async revokeGoogleTokens(
        @Param('projectId') projectId: string,
        @Query('type') type: string,
        @UserId() userId: string
    ) {
        return firstValueFrom(
            this.integrationsClient.send('integrations.google.revokeTokens', {
                userId,
                projectId,
                type
            })
        );
    }

    @Get('google/status/:projectId')
    async getGoogleIntegrationStatus(
        @Param('projectId') projectId: string,
        @UserId() userId: string
    ) {
        return firstValueFrom(
            this.integrationsClient.send('integrations.google.getStatus', {
                userId,
                projectId
            })
        );
    }

    // google sheets

    @Get('sheets/list-spreadsheets')
    async listSpreadsheets(@Query('userEmail') userEmail: string) {
        return firstValueFrom(
            this.integrationsClient.send('sheets.listSpreadsheets', {
                userEmail
            })
        );
    }

    @Post('sheets/create')
    async createNewSpreadsheet(
        @Body() body: { userEmail: string; title: string }
    ) {
        return firstValueFrom(
            this.integrationsClient.send('sheets.createNewSpreadsheet', {
                userEmail: body.userEmail,
                title: body.title
            })
        );
    }

    @Post('sheets/createTable')
    async createTable(
        @Body()
        data: {
            userEmail: string;
            spreadsheetId: string;
            sheetName: string;
            headers: string[];
            rows: any[][];
        }
    ) {
        const response = await firstValueFrom(
            this.integrationsClient.send('google_sheets.create_table', data)
        );

        return response;
    }

    @Post('sheets/rename')
    async renameSpreadsheet(
        @Body()
        body: {
            userEmail: string;
            spreadsheetId: string;
            newTitle: string;
        }
    ) {
        return firstValueFrom(
            this.integrationsClient.send('sheets.rename', {
                userEmail: body.userEmail,
                spreadsheetId: body.spreadsheetId,
                newTitle: body.newTitle
            })
        );
    }

    @Get('sheets/list-tabs/:spreadsheetId')
    async listAllSheets(
        @Param('spreadsheetId') spreadsheetId: string,
        @Query('userEmail') userEmail: string
    ) {
        return firstValueFrom(
            this.integrationsClient.send('sheets.listTabs', {
                userEmail,
                spreadsheetId
            })
        );
    }

    // TABS IN GOOGLE SHEETS
    @Post('sheets/create-tab')
    async createTab(@Body() data: { userEmail: string; title: string }) {
        return firstValueFrom(
            this.integrationsClient.send('sheets.createTab', {
                userEmail: data.userEmail,
                title: data.title
            })
        );
    }

    @Delete('sheets/delete-tab')
    async deleteTab(
        @Body()
        data: {
            userEmail: string;
            spreadsheetId: string;
            sheetId: number;
        }
    ) {
        return firstValueFrom(
            this.integrationsClient.send('sheets.deleteTab', {
                userEmail: data.userEmail,
                spreadsheetId: data.spreadsheetId,
                sheetId: data.sheetId
            })
        );
    }

    @Put('sheets/rename-tab')
    async renameTab(
        @Body()
        data: {
            userEmail: string;
            spreadsheetId: string;
            sheetId: number;
            newTitle: string;
        }
    ) {
        return firstValueFrom(
            this.integrationsClient.send('sheets.renameTab', {
                userEmail: data.userEmail,
                spreadsheetId: data.spreadsheetId,
                sheetId: data.sheetId,
                newTitle: data.newTitle
            })
        );
    }

    // GOOGLE SHEETS DATA METHODS
    @Get('sheets/data')
    async getSheetData(
        @Query()
        query: {
            userEmail: string;
            spreadsheetId: string;
            range: string;
        }
    ) {
        return firstValueFrom(
            this.integrationsClient.send('sheets.getSheetData', {
                userEmail: query.userEmail,
                spreadsheetId: query.spreadsheetId,
                range: query.range
            })
        );
    }

    @Post('sheets/append-row')
    async appendRow(
        @Body()
        data: {
            userEmail: string;
            spreadsheetId: string;
            range: string;
            values: any[][];
        }
    ) {
        return firstValueFrom(
            this.integrationsClient.send('sheets.appendRow', {
                userEmail: data.userEmail,
                spreadsheetId: data.spreadsheetId,
                range: data.range,
                values: data.values
            })
        );
    }

    @Put('sheets/update-range')
    async updateRange(
        @Body()
        data: {
            userEmail: string;
            spreadsheetId: string;
            range: string;
            values: any[][];
        }
    ) {
        return firstValueFrom(
            this.integrationsClient.send('sheets.updateRange', {
                userEmail: data.userEmail,
                spreadsheetId: data.spreadsheetId,
                range: data.range,
                values: data.values
            })
        );
    }

    @Delete('sheets/clear-range')
    async clearRange(
        @Body()
        data: {
            userEmail: string;
            spreadsheetId: string;
            range: string;
        }
    ) {
        return firstValueFrom(
            this.integrationsClient.send('sheets.clearRange', {
                userEmail: data.userEmail,
                spreadsheetId: data.spreadsheetId,
                range: data.range
            })
        );
    }

    // ==================== ROW OPERATIONS ====================

    @Post('sheets/insert-rows')
    async insertRows(
        @Body()
        data: {
            userEmail: string;
            spreadsheetId: string;
            sheetId: number;
            startIndex: number;
            endIndex: number;
            inheritFromBefore?: boolean;
        }
    ) {
        return firstValueFrom(
            this.integrationsClient.send('sheets.insertRows', {
                userEmail: data.userEmail,
                spreadsheetId: data.spreadsheetId,
                sheetId: data.sheetId,
                startIndex: data.startIndex,
                endIndex: data.endIndex,
                inheritFromBefore: data.inheritFromBefore
            })
        );
    }

    @Delete('sheets/delete-rows')
    async deleteRows(
        @Body()
        data: {
            userEmail: string;
            spreadsheetId: string;
            sheetId: number;
            startIndex: number;
            endIndex: number;
        }
    ) {
        return firstValueFrom(
            this.integrationsClient.send('sheets.deleteRows', {
                userEmail: data.userEmail,
                spreadsheetId: data.spreadsheetId,
                sheetId: data.sheetId,
                startIndex: data.startIndex,
                endIndex: data.endIndex
            })
        );
    }

    @Get('sheets/read-row')
    async readRow(
        @Query()
        query: {
            userEmail: string;
            spreadsheetId: string;
            range: string;
        }
    ) {
        return firstValueFrom(
            this.integrationsClient.send('sheets.readRow', {
                userEmail: query.userEmail,
                spreadsheetId: query.spreadsheetId,
                range: query.range
            })
        );
    }

    @Put('sheets/update-row')
    async updateRow(
        @Body()
        data: {
            userEmail: string;
            spreadsheetId: string;
            range: string;
            values: any[][];
        }
    ) {
        return firstValueFrom(
            this.integrationsClient.send('sheets.updateRow', {
                userEmail: data.userEmail,
                spreadsheetId: data.spreadsheetId,
                range: data.range,
                values: data.values
            })
        );
    }

    // ==================== COLUMN OPERATIONS ====================

    @Post('sheets/insert-columns')
    async insertColumns(
        @Body()
        data: {
            userEmail: string;
            spreadsheetId: string;
            sheetId: number;
            startIndex: number;
            endIndex: number;
            inheritFromBefore?: boolean;
        }
    ) {
        return firstValueFrom(
            this.integrationsClient.send('sheets.insertColumns', {
                userEmail: data.userEmail,
                spreadsheetId: data.spreadsheetId,
                sheetId: data.sheetId,
                startIndex: data.startIndex,
                endIndex: data.endIndex,
                inheritFromBefore: data.inheritFromBefore
            })
        );
    }

    @Delete('sheets/delete-columns')
    async deleteColumns(
        @Body()
        data: {
            userEmail: string;
            spreadsheetId: string;
            sheetId: number;
            startIndex: number;
            endIndex: number;
        }
    ) {
        return firstValueFrom(
            this.integrationsClient.send('sheets.deleteColumns', {
                userEmail: data.userEmail,
                spreadsheetId: data.spreadsheetId,
                sheetId: data.sheetId,
                startIndex: data.startIndex,
                endIndex: data.endIndex
            })
        );
    }

    @Get('sheets/read-column')
    async readColumn(
        @Query()
        query: {
            userEmail: string;
            spreadsheetId: string;
            range: string;
        }
    ) {
        return firstValueFrom(
            this.integrationsClient.send('sheets.readColumn', {
                userEmail: query.userEmail,
                spreadsheetId: query.spreadsheetId,
                range: query.range
            })
        );
    }

    @Put('sheets/update-column')
    async updateColumn(
        @Body()
        data: {
            userEmail: string;
            spreadsheetId: string;
            range: string;
            values: any[][];
        }
    ) {
        return firstValueFrom(
            this.integrationsClient.send('sheets.updateColumn', {
                userEmail: data.userEmail,
                spreadsheetId: data.spreadsheetId,
                range: data.range,
                values: data.values
            })
        );
    }

    // ==================== SHEET OPERATIONS ====================

    @Get('sheets/get-sheet-id')
    async getSheetId(
        @Query()
        query: {
            userEmail: string;
            spreadsheetId: string;
            sheetName: string;
        }
    ) {
        return firstValueFrom(
            this.integrationsClient.send('sheets.getSheetId', {
                userEmail: query.userEmail,
                spreadsheetId: query.spreadsheetId,
                sheetName: query.sheetName
            })
        );
    }

    @Delete('sheets/delete-sheet')
    async deleteSheet(
        @Body()
        data: {
            userEmail: string;
            spreadsheetId: string;
            sheetId: number;
        }
    ) {
        return firstValueFrom(
            this.integrationsClient.send('sheets.deleteSheet', {
                userEmail: data.userEmail,
                spreadsheetId: data.spreadsheetId,
                sheetId: data.sheetId
            })
        );
    }

    // ==================== BATCH OPERATIONS ====================

    @Post('sheets/batch-update')
    async batchUpdate(
        @Body()
        data: {
            userEmail: string;
            spreadsheetId: string;
            requests: any[];
        }
    ) {
        return firstValueFrom(
            this.integrationsClient.send('sheets.batchUpdate', {
                userEmail: data.userEmail,
                spreadsheetId: data.spreadsheetId,
                requests: data.requests
            })
        );
    }

    // Discord Integration Routes
    @Get('discord/auth-url')
    async generateDiscordAuthUrl(@Query('state') state?: string) {
        return firstValueFrom(
            this.integrationsClient.send(
                'discord.auth.generateUrl',
                state || 'default'
            )
        );
    }

    @Public()
    @Get('discord/callback')
    async handleDiscordCallback(
        @Query('code') code: string,
        @Query('state') state: string,
        @Query('error') error: string,
        @Res() res: Response
    ) {
        let decodedState: { projectId: string; userId: string; slug: string };
        try {
            decodedState = JSON.parse(
                Buffer.from(state, 'base64url').toString()
            );
        } catch (e) {
            console.error('Failed to decode state:', e);
            return res.redirect(
                `${this.baseUrl}/integrations?status=error&slug=discord`
            );
        }

        const { projectId, userId, slug } = decodedState;
        console.log('discord callback state', decodedState);

        // Step 2: Handle OAuth error from Google
        if (error) {
            console.error('discord OAuth error:', error);
            return res.redirect(
                this.buildRedirectUrl(projectId, slug, 'error')
            );
        }

        try {
            // Step 3: Forward to microservice
            const result = await firstValueFrom(
                this.integrationsClient.send('discord.auth.handleCallback', {
                    code,
                    userId
                })
            );
            console.log('discord login success:', result);
            return res.redirect(
                this.buildRedirectUrl(projectId, slug, 'success')
            );
        } catch (err: any) {
            console.error(
                'Internal error during discord login:',
                err?.message || err
            );
            return res.redirect(
                this.buildRedirectUrl(projectId, slug, 'error')
            );
        }
    }

    @Get('discord/start')
    async startDiscordBot() {
        return firstValueFrom(
            this.integrationsClient.send('discord.start', {})
        );
    }

    @Post('discord/send-dm')
    async sendDiscordDm(@Body() data: { userId: string; content: string }) {
        return firstValueFrom(
            this.integrationsClient.send('discord.sendDm', data)
        );
    }

    @Get('discord/servers-with-bot-access')
    async getDiscordServers(@Query('userId') userId: string) {
        console.log(userId, 'getting discord servers');
        return firstValueFrom(
            this.integrationsClient.send('discord.servers.withBotAccess', {
                userId
            })
        );
    }

    @Get('discord/guilds/:username')
    async getUserDiscordServers(@Param('username') username: string) {
        console.log('username', username);

        let data = {
            username: username
        };

        return firstValueFrom(
            this.integrationsClient.send('discord.servers.user', data)
        );
    }

    @Get('discord/server-users/:serverId')
    async getDiscordServerUsers(@Param('serverId') serverId: string) {
        return firstValueFrom(
            this.integrationsClient.send('discord.serverUsers', { serverId })
        );
    }

    @Delete('discord/logout')
    async disconnectDiscord(@Query('username') username: string) {
        return firstValueFrom(
            this.integrationsClient.send('discord.logout', { username })
        );
    }

    @Get('discord/checkStatus')
    async checkStatusDiscord(@Query('userId') userId: string) {
        return firstValueFrom(
            this.integrationsClient.send('discord.checkStatus', { userId })
        );
    }

    @Get('discord/analytics')
    async getDiscordAnalytics(
        @Query('guildId') guildId: string,
        @Query('from') from: string,
        @Query('to') to: string
    ) {
        return firstValueFrom(
            this.integrationsClient.send('discord.analytics.range', {
                guildId,
                from,
                to
            })
        );
    }

    @Get('discord/channels/:guildId')
    async listDiscordGuildChannels(@Param('guildId') guildId: string) {
        return firstValueFrom(
            this.integrationsClient.send('discord.guild.channels', { guildId })
        );
    }

    @Post('discord/send-message')
    async sendDiscordMessage(
        @Body()
        data: {
            guildId: string;
            channelId: string;
            content: string;
            username: string;
        }
    ) {
        return firstValueFrom(
            this.integrationsClient.send('discord.channel.sendMessage', data)
        );
    }

    // Gmail Integration Routes
    @Public()
    @Public()
    @Post('gmail/push/')
    async receivePush(@Body() body: any) {
        const message = body.message;

        // Validate the push notification is from Google
        if (!message || !message.data) {
            throw new BadRequestException(
                'Invalid Gmail push notification format'
            );
        }

        // TODO: Implement signature verification for Gmail push notifications
        // See: https://developers.google.com/gmail/api/guides/push#verifying_push_notifications

        console.log(message, '.........................');
        return firstValueFrom(
            this.integrationsClient
                .send('gmail.watch.messages', { message })
                .pipe(defaultIfEmpty({ ok: true }))
        );
    }

    @Delete('gmail/stop/watch')
    async stopWatch(@Query('email') email: string) {
        return firstValueFrom(
            this.integrationsClient
                .send('gmail.stop.watch', { email })
                .pipe(defaultIfEmpty({ ok: true }))
        );
    }

    @Get('gmail/emails')
    async getGmailEmails(
        @Query('email') email: string,
        @Query('label') label?: string,
        @Query('maxResults') maxResults?: number,
        @Query('pageToken') pageToken?: string
    ) {
        return firstValueFrom(
            this.integrationsClient.send('gmail.emails', {
                userEmail: { email },
                label,
                maxResults: maxResults,
                pageToken: pageToken
            })
        );
    }

    @Get('gmail/email/:id')
    async getGmailEmailById(
        @Param('id') id: string,
        @Query('email') email: string
    ) {
        return firstValueFrom(
            this.integrationsClient.send('gmail.emailById', {
                userEmail: { email },
                id
            })
        );
    }

    @Post('gmail/email/:id/reply')
    async replyToGmailEmail(
        @Param('id') id: string,
        @Body() data: { email: string; reply: string }
    ) {
        console.log('id:', id, 'data:', data);
        const userEmail = { email: data.email };
        return firstValueFrom(
            this.integrationsClient.send('gmail.emailReply', {
                userEmail,
                id,
                reply: data.reply
            })
        );
    }

    @Post('gmail/send-email')
    async sendGmailEmail(@Body() dto: SendEmailDto) {
        return firstValueFrom(
            this.integrationsClient.send('gmail.sendEmail', dto)
        );
    }

    @Post('gmail/send-email/from-bot')
    async sendGmailEmailFromBot(
        @Body()
        dto: {
            accountEmail: string;
            to: string;
            subject: string;
            bodyText: string;
        }
    ) {
        return firstValueFrom(
            this.integrationsClient.send('gmail.sendEmail.fromBot', {
                accountEmail: dto.accountEmail,
                to: dto.to,
                subject: dto.subject,
                bodyText: dto.bodyText
            })
        );
    }

    @Delete('gmail/logout')
    async logoutGmail(@Query('email') email: string) {
        return firstValueFrom(
            this.integrationsClient.send('gmail.logout', { email })
        );
    }

    // YouTube Integration Routes
    @Get('youtube/check-credentails')
    async checkYoutubeCredentails(@Query('email') email: string) {
        return firstValueFrom(
            this.integrationsClient.send('youtube.checkCredentials', { email })
        );
    }

    @Get('youtube/channel-details')
    async getChannelDetails(@Query('email') email: string) {
        return firstValueFrom(
            this.integrationsClient.send('youtube.getChannelDetails', { email })
        );
    }

    @Get('youtube/videos')
    async getMyVideos(
        @Query('userId') userId: string,
        @Query('pageToken') pageToken?: string
    ) {
        return firstValueFrom(
            this.integrationsClient.send('youtube.getMyVideos', {
                userId,
                pageToken
            })
        );
    }

    @Get('youtube/read/comments')
    async readComments(
        @Query('videoId') videoId: string,
        @Query('userId') userId: string,
        @Query('nextPageToken') nextPageToken?: string
    ) {
        console.log('reading comments...............');
        return firstValueFrom(
            this.integrationsClient.send('youtube.readComments.onVideo', {
                videoId,
                userId,
                nextPageToken
            })
        );
    }

    @Post('youtube/add/comments')
    async addComment(
        @Body() body: { commentText: string; videoId: string; userId: string }
    ) {
        const { commentText, videoId, userId } = body;
        return firstValueFrom(
            this.integrationsClient.send('youtube.addComment', {
                videoId,
                commentText,
                userId
            })
        );
    }

    @Delete('youtube/delete/comment')
    async deleteComment(@Body() body: { commentId: string; userId: string }) {
        const { commentId, userId } = body;

        return firstValueFrom(
            this.integrationsClient.send('youtube.deleteComment', {
                commentId: body.commentId,
                userId: body.userId
            })
        );
    }

    @Post('youtube/create-and-auth')
    async createAndAuthn(
        @Body()
        body: {
            userId: string;
            clientId: string;
            clientSecret: string;
            projectId: string;
        }
    ) {
        return firstValueFrom(
            this.integrationsClient.send('youtube.create.and.authN', body)
        );
    }

    @Public()
    @Get('youtube/self/callback')
    async callback(
        @Query('code') code: string,
        @Query('state') state: string,
        @Query('scope') scope: string,
        @Query('error') error: string,
        @Res() res: Response
    ) {
        if (error) {
            console.error('YOutubes OAuth error:', error);
            return res.redirect(
                this.buildRedirectUrl('projectId', 'youtube', 'error')
            );
        }

        const stateData = JSON.parse(
            Buffer.from(state as string, 'base64url').toString()
        );
        const { userId, projectId } = stateData;
        console.log('userID', userId, 'projectId', projectId);

        try {
            // Step 3: Forward to microservice
            const result = await firstValueFrom(
                this.integrationsClient.send('youtube.callback', {
                    code,
                    userId
                })
            );

            console.log('Google login success:', result);
            return res.redirect(
                this.buildRedirectUrl(projectId, 'youtube_self', 'success')
            );
        } catch (err: any) {
            console.error(
                'Internal error during Google login:',
                err?.message || err
            );
            return res.redirect(
                this.buildRedirectUrl(projectId, 'youtube_self', 'error')
            );
        }
    }

    //youtubeSelf.status
    @Get('youtubeSelf/status')
    async getyoutubeSelfStatus(@Query('userId') userId: string) {
        console.log({ userId }, 'youuuuuuuuuuuuuu')
        return await firstValueFrom(
            this.integrationsClient.send('youtubeSelf.status', {
                userId
            })
        );
    }

    @Get('youtube/readComments/')
    async readcomments(@Query('userId') userId: string) {
        console.log(userId, 'youtube.logout.selfAuth');
        return await firstValueFrom(
            this.integrationsClient.send('youtube.readComments', { userId })
        );
    }


    @Delete('youtube/logout/polling')
    async logOutPolling(@Query('userEmail') userEmail: string) {
        await firstValueFrom(
            this.integrationsClient.send('youtube.logout.selfAuth', { userEmail })
        );
        return "deleted"
    }

    @Get('youtube/analytics')
    async getYoutubeAnalytics(
        @Query('userId') userId: string,
        @Query('userEmail') userEmail: string,
        @Query('startDate') startDate: string,
        @Query('endDate') endDate: string,
        @Query('metrics') metrics: string,
        @Query('dimensions') dimensions?: string,
        @Query('filters') filters?: string,
    ) {
        return await firstValueFrom(
            this.integrationsClient.send('youtube.analytics.channel', {
                userEmail,
                startDate,
                endDate,
                metrics,
                dimensions,
                filters,
                userId
            })
        );
    }

    // Outlook Integration Routes
    @Get('outlook/signin')
    async outlookSignIn(@Query('state') state: string) {

        console.log('state', state);

        return firstValueFrom(
            this.integrationsClient.send('outlook.signin', { state })
        );
    }

    @Public()
    @Get('outlook/redirect')
    async getOutlookToken(
        @Query('code') code: string,
        @Query('state') state: string,
        @Query('scope') scope: string,
        @Query('error') error: string,
        @Res() res: Response
    ) {
        let decodedState: { projectId: string; userId: string; slug: string };
        try {
            decodedState = JSON.parse(
                Buffer.from(state, 'base64url').toString()
            );
        } catch (e) {
            console.error('Failed to decode state:', e);
            return res.redirect(
                `${this.baseUrl}/integrations?status=error&slug=outlook`
            );
        }

        const { projectId, userId, slug } = decodedState;
        console.log('Outlook callback state', decodedState);

        // Step 2: Handle OAuth error from Google

        if (error) {
            console.error('Outlook OAuth error:', error);
            return res.redirect(
                this.buildRedirectUrl(projectId, slug, 'error')
            );
        }

        try {
            // Step 3: Forward to microservice
            const result = await firstValueFrom(
                this.integrationsClient.send('outlook.redirect', {
                    code,
                    userId
                })
            );
            console.log('Outlook login success:', result);
            return res.redirect(
                this.buildRedirectUrl(projectId, slug, 'success')
            );
        } catch (err: any) {
            console.error(
                'Internal error during Outlook login:',
                err?.message || err
            );
            return res.redirect(
                this.buildRedirectUrl(projectId, slug, 'error')
            );
        }
    }

    @Get('outlook/status')
    async getOutlookStatus(@Query('userId') userId: string) {
        return await firstValueFrom(
            this.integrationsClient.send('outlook.status', {
                userId
            })
        );
    }

    @Public()
    @Post('outlook/webhook')
    async outlookWebhookNotification(
        @Query('validationToken') validationToken: string,
        @Body() data: any,
        @Res() res: Response
    ) {
        console.log('Received Outlook webhook notification:', data);
        console.log('verifying webhook with token:', validationToken);
        if (validationToken) {
            return res.status(200).send(validationToken); // ✅ verification
        }
        return firstValueFrom(
            this.integrationsClient.send('outlook.webhook.notification', data)
        );
    }

    @Delete('outlook/unsubscribeByMail')
    async outlookUnsubscribeByMail(@Query('email') email: string) {
        return firstValueFrom(
            this.integrationsClient.send('outlook.revoke.subscription', {
                email
            })
        );
    }

    @Delete('outlook/unsubscribe')
    async outlookUnsubscribe(@Query('userId') userId: string) {
        return firstValueFrom(
            this.integrationsClient.send('outlook.revoke.byUserId', { userId })
        );
    }

    @Get('outlook/emails')
    async getOutlookEmails(@Query('email') email: string) {
        return firstValueFrom(
            this.integrationsClient.send('outlook.emails', { email })
        );
    }

    @Get('outlook/email/:id')
    async readOutlookEmail(@Param('id') id: string) {
        return firstValueFrom(
            this.integrationsClient.send('outlook.emailId', { id })
        );
    }

    @Post('outlook/email/:id/reply')
    async replyToOutlookEmail(
        @Param('id') id: string,
        @Body() data: { message: string }
    ) {
        return firstValueFrom(
            this.integrationsClient.send('outlook.emailReply', {
                id,
                message: data.message
            })
        );
    }

    @Get('outlook/get-all-my-accounts')
    async getAllMyAccounts(@Query('userId') userId: string) {
        return firstValueFrom(
            this.integrationsClient.send('outlook.getAllMyAccounts', { userId })
        );
    }

    @Post('outlook/send-email')
    async sendOutlookEmail(@Body() dto: any) {
        return firstValueFrom(
            this.integrationsClient.send('outlook.sendEmail', dto)
        );
    }

    @Delete('outlook/logout')
    async logoutOutlook(@Query('userId') userEmail: string) {
        console.log('Logging out Outlook for user:', userEmail);
        return firstValueFrom(
            this.integrationsClient.send('outlook.logout', { userEmail })
        );
    }

    // Telegram Integration Routes
    @Post('telegram/start-login')
    @UseGuards(JwtAuthGuard)
    async startTelegramLogin(
        @Body() data: { phone: string },
        @UserId() userId: string
    ) {
        console.log(
            'Starting Telegram login for user:',
            userId,
            'with phone:',
            data
        );

        return firstValueFrom(
            this.integrationsClient.send('telegram.startLogin', data)
        );
    }

    @Post('telegram/confirm-code')
    @UseGuards(JwtAuthGuard)
    async confirmTelegramCode(
        @Body() data: { phone: string; code: string },
        @UserId() userId: string
    ) {
        return firstValueFrom(
            this.integrationsClient.send('telegram.confirmCode', {
                ...data,
                userId
            })
        );
    }

    @Get('telegram/messages')
    @UseGuards(JwtAuthGuard)
    async getTelegramMessages(
        @Body() data: { phone: string },
        @UserId() userId: string
    ) {
        return firstValueFrom(
            this.integrationsClient.send('telegram.getMessages', {
                ...data,
                userId
            })
        );
    }

    @Get('telegram/chats')
    @UseGuards(JwtAuthGuard)
    async getTelegramChats(
        @Body() data: { phone: string },
        @UserId() userId: string
    ) {
        return firstValueFrom(
            this.integrationsClient.send('telegram.getChats', {
                ...data,
                userId
            })
        );
    }

    @Get('telegram/chats-with')
    @UseGuards(JwtAuthGuard)
    async getTelegramChatsWith(
        @Body() data: { phone: string; chatid: string; accessHash: string },
        @UserId() userId: string
    ) {
        return firstValueFrom(
            this.integrationsClient.send('telegram.getChatsWith', {
                ...data,
                userId
            })
        );
    }

    @Post('telegram/reply')
    async replyToTelegramMessage(
        @Body()
        data: {
            phoneNumber: string;
            chatId: string;
            messageId: string;
            text: string;
        },
        @UserId() userId: string
    ) {
        return firstValueFrom(
            this.integrationsClient.send('telegram.replyMessage', {
                ...data,
                userId
            })
        );
    }

    @Post('telegram/send-message')
    @UseGuards(JwtAuthGuard)
    async sendTelegramMessage(
        @Body()
        data: {
            phone: string;
            message: string;
            userId: string;
            accessHash: string;
        },
        @UserId() userId: string
    ) {
        return firstValueFrom(
            this.integrationsClient.send('telegram.sendMessage', {
                ...data,
                userId
            })
        );
    }

    @Delete('telegram/logout')
    async logoutTelegram(
        @Query('phone') phone: string,
        @Query('userId') userId: string
    ) {
        console.log('Logging out Telegram for user:', userId);

        if (!phone || !userId) {
            throw new BadRequestException('Missing phone or userId');
        }

        try {
            const result = await firstValueFrom(
                this.integrationsClient.send('telegram.logout', { phone, userId })
            );

            return { success: true, message: 'Telegram disconnected successfully.', data: result };
        } catch (err: any) {
            console.error('Logout error:', err.message || err);

            if (err.message?.includes('No session found')) {
                // Graceful handling if account is already disconnected
                return { success: true, message: 'No active Telegram session found, already disconnected.' };
            }

            // For other errors, still throw 500
            throw new InternalServerErrorException('Failed to logout from Telegram.');
        }
    }


    //telegram.checkStatus
    @Get('telegram/checkStatus')
    async checkStatusTelegram(@Query('userId') userId: string) {
        return firstValueFrom(
            this.integrationsClient.send('telegram.checkStatusAllAccount', {
                userId
            })
        );
    }

    @Get('telegram/has-credentials')
    @UseGuards(JwtAuthGuard)
    async hasTelegramCredentials(@UserId() userId: string) {
        console.log('data telegram service ===', userId);

        return await firstValueFrom(
            this.integrationsClient.send('telegram.hasCredentials', {
                userId
            })
        );
    }

    @Post('telegram/send')
    @UseGuards(JwtAuthGuard)
    async sendTelegramFromBot(
        @Body() messageData: { message: string },
        @Query('projectId') projectId: string,
        @UserId() userId: string
    ) {
        return await firstValueFrom(
            this.integrationsClient.send('telegram.sendMessageFromBot', {
                ...messageData,
                userId,
                projectId
            })
        );
    }

    // LLM Integration Routes
    @Get('llm/providers')
    async listLLMProviders() {
        return await firstValueFrom(
            this.integrationsClient.send('llm.providers', {})
        );
    }

    //llm provider fields
    @Get('llm/provider-fields')
    async getLLMProviderFields(@Query('providerId') providerId: string) {
        return await firstValueFrom(
            this.integrationsClient.send('llmProvider.fields', { providerId })
        );
    }

    //list model by provider id
    @Get('llm/models/by-provider')
    async listModelsByProvider(@Query('providerId') providerId: string) {
        if (!providerId) {
            throw new BadRequestException(
                'Provider ID query parameter is required'
            );
        }

        return await firstValueFrom(
            this.integrationsClient.send('list.models.byProviderId', {
                providerId
            })
        );
    }

    // list models of a providers
    @Get('llm/models')
    async listLLMModels(@Query('providerId') providerId: string) {
        if (!providerId) {
            throw new BadRequestException(
                'Provider ID query parameter is required'
            );
        }

        return await firstValueFrom(
            this.integrationsClient.send('list.models.byProviderId', {
                providerId
            })
        );
    }

    //create llm data
    @Post('llm/create-data')
    async createLLMData(@Body() data: any) {
        return await firstValueFrom(
            this.integrationsClient.send('llm.data.create', data)
        );
    }

    @Put('llm/update-data/:userId')
    async updateLLMData(
        @Param('userId') userId: string,
        @Body() data: Record<string, any>
    ) {
        return firstValueFrom(
            this.integrationsClient.send('llm.data.update', { userId, ...data })
        );
    }

    // Delete LLM data
    @Delete('llm/delete-data/:userId')
    async deleteLLMData(
        @Param('userId') userId: string,
        @Query('modelId') modelId: string,
    ) {
        if (!modelId) {
            throw new BadRequestException('modelId is required');
        }

        return firstValueFrom(
            this.integrationsClient.send('llm.data.delete', {
                userId,
                modelId,
            }),
        );
    }


    // Get user LLM data
    @Get('llm/get-user-llm/:userId')
    async getUserLLM(
        @Param('userId') userId: string,
        @Query('modelType') modelType?: 'chatting' | 'embedding',
        @Query('modelName') modelName?: string,
    ) {
        return firstValueFrom(
            this.integrationsClient.send('get.user.llm', { userId, modelType, modelName })
        );
    }

    //llm.user.all.models
    @Get('llm/get-all-user-llm/:userId')
    async getUserAllLLM(
        @Param('userId') userId: string,
        @Query('workflow') workflow?: string // comes as string "true"/"false"
    ) {
        const workflowFlag = workflow === 'true';

        return firstValueFrom(
            this.integrationsClient.send('llm.user.all.models', {
                userId,
                workflow: workflowFlag
            })
        );
    }

    // tiktok integration routes
    @Get('tiktok/auth-url')
    async generateTikTokAuthUrl(@Query('state') state?: string) {
        return firstValueFrom(
            this.integrationsClient.send('tiktok.getAuthUrl', { state })
        );
    }

    @Public()
    @Get('tiktok/redirect')
    async tiktokCallback(
        @Query('code') code: string,
        @Query('state') state: string,
        @Query('error') error: string,
        @Res() res: Response
    ) {
        let decodedState: { projectId: string; userId: string; slug: string };
        try {
            decodedState = JSON.parse(
                Buffer.from(state, 'base64url').toString()
            );
        } catch (e) {
            console.error('Failed to decode state:', e);
            return res.redirect(
                `${this.baseUrl}/integrations?status=error&slug=invalid_state`
            );
        }

        const { projectId, userId, slug } = decodedState;

        // Step 2: Handle OAuth error from TikTok
        if (error) {
            console.error('TikTok OAuth error:', error);
            return res.redirect(
                this.buildRedirectUrl(projectId, slug, 'error')
            );
        }

        try {
            // Step 3: Forward to microservice
            const result = await firstValueFrom(
                this.integrationsClient.send('tiktok.exchangeCodeForToken', {
                    code,
                    userId
                })
            );
            return res.redirect(
                this.buildRedirectUrl(projectId, slug, 'success')
            );
        } catch (err: any) {
            console.error(
                'Internal error during TikTok login:',
                err?.message || err
            );
            return res.redirect(
                this.buildRedirectUrl(projectId, slug, 'error')
            );
        }
    }

    // refresh token
    @Get('tiktok/refresh-token')
    async refreshTikTokToken(@Query('displayName') displayName: string) {
        return firstValueFrom(
            this.integrationsClient.send('tiktok.refreshAccessToken', {
                displayName
            })
        );
    }
    // logout
    @Delete('tiktok/logout')
    async logoutTikTok(@Query('displayName') displayName: string) {
        return firstValueFrom(
            this.integrationsClient.send('tiktok.logout', { displayName })
        );
    }

    //tiktok.checkStatus
    @Get('tiktok/checkStatus')
    async checkStatusTikTok(@Query('userId') userId: string) {

        return firstValueFrom(
            this.integrationsClient.send('tiktok.checkStatusAllAccounts', {
                userId
            })
        );
    }

    @Get('tiktok/user-videos')
    async getTikTokUserVideos(
        @Query('displayName') displayName: string,
        @Query('cursor') cursor?: number
    ) {
        return firstValueFrom(
            this.integrationsClient.send('tiktok.getUserVideos', {
                displayName,
                cursor
            })
        );
    }

    @Post('tiktok/post-video')
    @UseInterceptors(FileInterceptor('file')) // Accepts file upload
    async postTikTokVideo(
        @UploadedFile() file: Express.Multer.File,
        @Body()
        body: { displayName: string; title: string; privacyLevel?: string }
    ) {
        if (!file) {
            throw new Error('No file uploaded');
        }

        // Construct the payload for microservice
        const payload = {
            displayName: body.displayName,
            title: body.title,
            privacyLevel: body.privacyLevel ?? 'SELF_ONLY',
            file
        };

        return firstValueFrom(
            this.integrationsClient.send('tiktok.uploadVideo', payload)
        );
    }

    // schedule video post
    //get user events
    @Get('getScheduled/events')
    async getUserEvents(
        @Query('userId') userId: string,
        @Query('page') page?: string,
        @Query('pageSize') pageSize?: string
    ) {
        return firstValueFrom(
            this.integrationsClient.send('schedule.fetchEvents', {
                userId,
                page,
                pageSize
            })
        );
    }

    // delete event
    @Delete('delete/scheduledEvent')
    async deleteScheduledEvent(
        @Query('eventId') eventId: string,
        @Query('userId') userId: string
    ) {
        return firstValueFrom(
            this.integrationsClient.send('delete.scheduledEvent', {
                eventId,
                userId
            })
        );
    }

    @Post('schedule/video-post')
    @UseInterceptors(FileInterceptor('file'))
    async scheduleVideoPost(
        @UploadedFile() file: Express.Multer.File,
        @Body()
        body: {
            userId: string;
            title: string;
            privacyLevel?: string;
            scheduledTime: string;
            eventTypes: string;
            tags?: string;
            description?: string;
        }
    ) {
        if (!file) {
            throw new Error('No file uploaded');
        }
        let events;
        if (typeof body.eventTypes === 'string') {
            events = body.eventTypes.split(',').map((event) => event.trim());
        }
        console.log('Scheduling video post with data:', body, events);

        const payload: {
            userId: string;
            title: string;
            file: Express.Multer.File;
            tags?: string[];
            description?: string;
        } = {
            userId: body.userId,
            title: body.title,
            file
        };

        if (body.tags?.trim()) {
            payload.tags = body.tags.split(' ').map((tag) => tag.trim());
        }

        // ✅ Only add description if provided
        if (body.description?.trim()) {
            payload.description = body.description;
        }

        return firstValueFrom(
            this.integrationsClient.send('schedule.videoPost', {
                userId: body.userId,
                payload,
                scheduledTime: body.scheduledTime,
                eventTypes: events
            })
        );
    }

    // Slack Integration Routes

    @Get('slack/login')
    async loginSlack(@Query('state') state: string) {
        return firstValueFrom(
            this.integrationsClient.send('slack.login', state)
        );
    }

    @Delete('slack/logout')
    async logoutSlack(@Query('teamName') teamName: string) {
        return firstValueFrom(
            this.integrationsClient.send('slack.logout', { teamName })
        );
    }

    @Get('slack/status')
    async slackCheckStatus(@Query('userId') userId: string) {
        return firstValueFrom(
            this.integrationsClient.send('slack.status', { userId })
        );
    }

    @Public()
    @Get('slack/redirect')
    async slackRedirect(
        @Query('code') code: string,
        @Query('state') state: string,
        @Query('scope') scope: string,
        @Query('error') error: string,
        @Res() res: Response
    ) {
        let decodedState: { projectId: string; userId: string; slug: string };
        try {
            decodedState = JSON.parse(
                Buffer.from(state, 'base64url').toString()
            );
        } catch (e) {
            console.error('Failed to decode state:', e);
            return res.redirect(
                `${this.baseUrl}/integrations?status=error&slug=invalid_state`
            );
        }

        const { projectId, userId, slug } = decodedState;
        console.log('Slack callback state', decodedState);

        // Step 2: Handle OAuth error from Slack
        if (error) {
            console.error('Slack OAuth error:', error);
            return res.redirect(
                this.buildRedirectUrl(projectId, slug, 'error')
            );
        }

        try {
            // Step 3: Forward to microservice
            const result = await firstValueFrom(
                this.integrationsClient.send('slack.callback', { code, userId })
            );
            console.log('Slack login success:', result);
            return res.redirect(
                this.buildRedirectUrl(projectId, slug, 'success')
            );
        } catch (err: any) {
            console.error(
                'Internal error during Slack login:',
                err?.message || err
            );
            return res.redirect(
                this.buildRedirectUrl(projectId, slug, 'error')
            );
        }
    }

    @Public()
    @Post('slack/events')
    async handleEvent(@Body() body: any, @Res() res) {
        if (body.type === 'url_verification') {
            return res.json({ challenge: body.challenge });
        }

        await firstValueFrom(
            this.integrationsClient
                .send('slack.listenForEvents', body)
                .pipe(defaultIfEmpty({ ok: true }))
        );
        res.sendStatus(200);
    }

    @Get('slack/listChannels')
    async listUserChannel(@Query('teamName') teamName: string) {
        return firstValueFrom(
            this.integrationsClient.send('slack.listChannels', { teamName })
        );
    }

    @Get('slack/analytics/channel-engagement')
    async channelEngagement(
        @Query('userId') teamName: string,
        @Query('channelId') channelId: string
    ) {
        return firstValueFrom(
            this.integrationsClient.send('slack.analytics.channelEngagement', {
                teamName,
                channelId
            })
        );
    }

    @Get('slack/add-app-channel')
    async addAppToChannel(
        @Query('teamName') teamName: string,
        @Query('channelId') channelId: string
    ) {
        return firstValueFrom(
            this.integrationsClient.send('slack.addAppToChannel', {
                teamName,
                channelId
            })
        );
    }

    @Get('slack/analytics/top-engaged-users')
    async topEngagedUser(
        @Query('teamName') teamName: string,
        @Query('channelId') channelId: string
    ) {
        return firstValueFrom(
            this.integrationsClient.send('slack.analytics.topEngagedUsers', {
                teamName,
                channelId
            })
        );
    }

    @Get('slack/analytics/best-posting-times')
    async bestPostingTimes(
        @Query('teamName') teamName: string,
        @Query('channelId') channelId: string
    ) {
        return firstValueFrom(
            this.integrationsClient.send('slack.analytics.bestPostingTimes', {
                teamName,
                channelId
            })
        );
    }

    @Get('slack/readChannelMessages')
    async readChannelMessages(
        @Query('teamName') teamName: string,
        @Query('channelId') channelId: string
    ) {
        return firstValueFrom(
            this.integrationsClient.send('slack.readChannelMessages', {
                teamName,
                channelId
            })
        );
    }

    @Post('slack/sendChannelMessage')
    async sendChannelMessage(
        @Body() data: { teamName: string; channelId: string; text: string }
    ) {
        return firstValueFrom(
            this.integrationsClient.send('slack.sendChannelMessage', data)
        );
    }

    @Delete('slack/logout')
    async logoutSlackUser(@Query('teamName') teamName: string) {
        return firstValueFrom(
            this.integrationsClient.send('slack.logoutUser', { teamName })
        );
    }

    // Google Drive Routes
    // @Get('google/drive/tokens/:projectId')
    // async getDriveTokens(
    //   @Param('projectId') projectId: string,
    //   @UserId() userId: string,
    // ) {
    //   return firstValueFrom(
    //     this.integrationsClient.send('integrations.drive.getTokens', {
    //       userId,
    //       projectId,
    //     }),
    //   );
    // }

    // @Delete('google/drive/revoke/:projectId')
    // async revokeDriveAccess(
    //   @Param('projectId') projectId: string,
    //   @UserId() userId: string,
    // ) {
    //   return firstValueFrom(
    //     this.integrationsClient.send('integrations.drive.revokeAccess', {
    //       userId,
    //       projectId,
    //     }),
    //   );
    // }

    // @Get('google/drive/files/:projectId')
    // @UseGuards(DriveAuthGuard)
    // async listDriveFiles(
    //   @Param('projectId') projectId: string,
    //   @UserId() userId: string,
    //   @Req() req: Request,
    // ) {
    //   const driveToken = (req as any).driveToken;
    //   return firstValueFrom(
    //     this.integrationsClient.send('integrations.drive.listFiles', {
    //       userId,
    //       projectId,
    //       accessToken: driveToken.accessToken,
    //     }),
    //   );
    // }

    // @Get('google/drive/search/:projectId')
    // @UseGuards(DriveAuthGuard)
    // async searchDriveFiles(
    //   @Param('projectId') projectId: string,
    //   @Query('query') query: string,
    //   @Query('mimeType') mimeType: string,
    //   @UserId() userId: string,
    //   @Req() req: Request,
    // ) {
    //   const driveToken = (req as any).driveToken;
    //   return firstValueFrom(
    //     this.integrationsClient.send('integrations.drive.searchFiles', {
    //       userId,
    //       projectId,
    //       query,
    //       mimeType,
    //       accessToken: driveToken.accessToken,
    //     }),
    //   );
    // }

    // @Post('google/drive/download/:projectId/:fileId')
    // @UseGuards(DriveAuthGuard)
    // async downloadDriveFile(
    //   @Param('projectId') projectId: string,
    //   @Param('fileId') fileId: string,
    //   @UserId() userId: string,
    //   @Req() req: Request,
    // ) {
    //   const driveToken = (req as any).driveToken;
    //   return firstValueFrom(
    //     this.integrationsClient.send('integrations.drive.downloadFile', {
    //       userId,
    //       projectId,
    //       fileId,
    //       accessToken: driveToken.accessToken,
    //     }),
    //   );
    // }

    // @Post('google/drive/webhook/:projectId')
    // async googleDriveWebhook(
    //   @Headers() headers: any,
    //   @Param('projectId') projectId: string,
    //   @Res() res: Response,
    // ) {
    //   // Send immediate response
    //   res.status(200).send('OK');

    //   // Process webhook asynchronously
    //   this.integrationsClient.emit('integrations.drive.webhook', {
    //     headers: {
    //       'x-goog-channel-id': headers['x-goog-channel-id'],
    //       'x-goog-resource-state': headers['x-goog-resource-state'],
    //       'x-goog-resource-id': headers['x-goog-resource-id'],
    //       'x-goog-channel-expiration': headers['x-goog-channel-expiration'],
    //     },
    //     projectId,
    //   });
    // }

    // @Post('google/drive/renew-channels/:userId')
    // async renewDriveChannels(@Param('userId') userId: string) {
    //   return firstValueFrom(
    //     this.integrationsClient.send('integrations.drive.renewChannels', {
    //       userId,
    //     }),
    //   );
    // }
}
