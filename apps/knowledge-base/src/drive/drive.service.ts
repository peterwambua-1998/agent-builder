import { InjectQueue } from '@nestjs/bullmq';
import {
    BadRequestException,
    HttpException,
    HttpStatus,
    Injectable,
    NotFoundException
} from '@nestjs/common';
import { pipeline } from 'stream';
import { promisify } from 'util';
import { DriveAuthService } from './drive-auth.service';
import * as fs from 'fs';
import * as path from 'path';
import { ConfigService } from '@nestjs/config';
import { Queue } from 'bullmq';
import { InjectModel } from '@nestjs/sequelize';
import { Token } from '../models/token.model';
import { DataSource } from '../models/dataSource.model';
import { drive_v3, google } from 'googleapis';
import { DriveChannel } from '../models/drive-channel.model';

const pipelineAsync = promisify(pipeline);

@Injectable()
export class DriveService {
    private readonly DOWNLOAD_DIR = path.join(
        __dirname,
        '../../uploads/google-drive'
    );

    constructor(
        private googleAuthService: DriveAuthService,
        private configService: ConfigService,
        @InjectQueue('document-queue') private documentQueue: Queue,
        @InjectQueue('drive') private driveQueue: Queue,
        @InjectModel(Token) private token: typeof Token,
        @InjectModel(DataSource) private dataSource: typeof DataSource,
        @InjectModel(DriveChannel) private driveChannel: typeof DriveChannel
    ) {
        if (!fs.existsSync(this.DOWNLOAD_DIR)) {
            fs.mkdirSync(this.DOWNLOAD_DIR, { recursive: true });
        }
    }

    async getAuthStatus(userId: string, projectId: string) {
        try {
            const driveToken = await this.token.findOne({
                where: { userId, type: 'drive', projectId }
            });

            return {
                authorized: !!driveToken,
                expiryDate: driveToken?.expiryDate || null
            };
        } catch (error) {
            throw error;
        }
    }

    async revokeAccess(userId: string, projectId: string) {
        try {
            const driveToken = await this.token.findOne({
                where: { userId, projectId }
            });

            if (driveToken) {
                const oauth2Client =
                    await this.googleAuthService.getDriveClient({
                        access_token: driveToken.accessToken,
                        refresh_token: driveToken.refreshToken
                    });

                try {
                    await oauth2Client.revokeToken(driveToken.refreshToken);
                } catch (error) {
                    console.error('Token revocation error:', error);
                }

                await driveToken.destroy();
            }

            return { success: true };
        } catch (error) {
            console.log(error);
            throw new HttpException(
                'Failed to revoke access',
                HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }

    async listFiles(userId: string, projectId: string, tokens: any) {
        const drive = google.drive({ version: 'v3', auth: tokens });

        const mimeTypes = [
            'audio/mpeg',
            'audio/wav',
            'application/pdf',
            'application/vnd.google-apps.document',
            'application/vnd.google-apps.presentation',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'application/vnd.openxmlformats-officedocument.presentationml.presentation',
            'application/msword',
            'text/csv'
        ];

        const searchQuery = `(${mimeTypes.map((type) => `mimeType = '${type}'`).join(' or ')}) and trashed = false`;

        const response = await drive.files.list({
            q: searchQuery,
            pageSize: 10,
            fields: 'nextPageToken, files(id, name, mimeType, webViewLink, iconLink, thumbnailLink)',
            orderBy: 'modifiedTime desc'
        });

        const files = response.data.files || [];
        const finalFiles: drive_v3.Schema$File[] = [];

        for (const file of files) {
            const dataSource = await this.dataSource.findOne({
                where: { userId, fileId: file.id, projectId }
            });
            if (!dataSource) {
                finalFiles.push(file);
            }
        }

        return finalFiles;
    }

    async downloadFile(
        fileId: string,
        projectId: string,
        userId: string,
        tokens: any,
        dataSource?: DataSource
    ): Promise<boolean> {
        const drive = google.drive({ version: 'v3', auth: tokens });

        // First get the file metadata to get the name and mimeType
        const fileMetadata = await drive.files.get({
            fileId: fileId,
            fields: 'name,mimeType,size'
        });

        const canUserDownload = fileMetadata.data.capabilities?.canDownload;

        if (canUserDownload == false && canUserDownload != undefined) {
            throw new BadRequestException('cannot download file', {
                cause: new Error(),
                description: 'cannot download file'
            });
        }

        let fileName = fileMetadata.data.name;
        const mimeType = fileMetadata.data.mimeType;

        if (!fileName) {
            throw new BadRequestException('file has no name', {
                cause: new Error(),
                description: 'file has no name'
            });
        }

        if (!mimeType) {
            throw new BadRequestException('file extension not available', {
                cause: new Error(),
                description: 'file extension not available'
            });
        }

        // Skip folders
        if (mimeType === 'application/vnd.google-apps.folder') {
            throw new BadRequestException('Cannot download folders', {
                cause: new Error(),
                description: 'Cannot download folders'
            });
        }

        let filePath;
        if (fileName) {
            fileName = fileName.replace(/[/\\?%*:|"<>]/g, '_');
            filePath = path.join(this.DOWNLOAD_DIR, fileName);
            if (fs.existsSync(filePath)) {
                const timestamp = new Date()
                    .toISOString()
                    .replace(/[:.]/g, '-');
                const ext = path.extname(fileName);
                const baseName = path.basename(fileName, ext);
                fileName = `${baseName}_${timestamp}${ext}`;
                filePath = path.join(this.DOWNLOAD_DIR, fileName);
            }
        }

        if (mimeType?.includes('application/vnd.google-apps')) {
            if (!dataSource) {
                ({ fileName, filePath } = await this.googleWorkSpaceFiles(
                    mimeType,
                    fileName,
                    filePath,
                    drive,
                    fileId,
                    projectId,
                    userId,
                    fileMetadata
                ));
            } else {
                ({ fileName, filePath } = await this.googleWorkSpaceFiles(
                    mimeType,
                    fileName,
                    filePath,
                    drive,
                    fileId,
                    projectId,
                    userId,
                    fileMetadata,
                    dataSource
                ));
            }
        } else {
            ({} = await this.regularFiles(
                drive,
                fileId,
                filePath,
                fileMetadata,
                projectId,
                userId,
                fileName,
                mimeType
            ));
        }

        return true;
    }

    private async googleWorkSpaceFiles(
        mimeType: string | null | undefined,
        fileName: string,
        filePath: any,
        drive: drive_v3.Drive,
        fileId: string,
        projectId: string,
        userId: string,
        fileMetadata,
        dataSource?: DataSource
    ) {
        let exportMimeType;
        let fileExtension;

        // Determine the export format based on the Google file type
        if (mimeType === 'application/vnd.google-apps.document') {
            exportMimeType =
                'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
            fileExtension = '.docx';
        } else if (mimeType === 'application/vnd.google-apps.spreadsheet') {
            exportMimeType =
                'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
            fileExtension = '.xlsx';
        } else if (mimeType === 'application/vnd.google-apps.presentation') {
            exportMimeType =
                'application/vnd.openxmlformats-officedocument.presentationml.presentation';
            fileExtension = '.pptx';
        } else if (mimeType === 'application/vnd.google-apps.drawing') {
            exportMimeType = 'image/png';
            fileExtension = '.png';
        } else {
            exportMimeType = 'application/pdf';
            fileExtension = '.pdf';
        }

        // Add appropriate extension if not already present
        if (fileName?.toLowerCase().endsWith(fileExtension)) {
            fileName += fileExtension;
            filePath = path.join(this.DOWNLOAD_DIR, fileName);
        }

        // Export the Google file
        const exportResponse = await drive.files.export(
            {
                fileId: fileId,
                mimeType: exportMimeType
            },
            {
                responseType: 'stream'
            }
        );

        // Create write stream
        const writer = fs.createWriteStream(filePath);

        // Use pipeline for better error handling
        pipelineAsync(exportResponse.data, writer);

        const response = await drive.changes.getStartPageToken({});

        const startPageToken = response.data.startPageToken;

        if (startPageToken == null) {
            throw new Error('startPageToken is unexpectedly null');
        }

        if (dataSource) {
            if (
                exportMimeType == 'application/pdf' ||
                exportMimeType ==
                    'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
                exportMimeType ==
                    'application/vnd.openxmlformats-officedocument.presentationml.presentation'
            ) {
                const job = await this.documentQueue.add(
                    'fromFile',
                    {
                        path: filePath,
                        originalname: fileName,
                        mimeType: exportMimeType,
                        userId,
                        dataSourceId: dataSource.id
                    },
                    {
                        attempts: 1,
                        backoff: { delay: 2000, type: 'fixed' },
                        removeOnComplete: true
                    }
                );
            }

            if (exportMimeType == 'png') {
                // this.queueFilesForProcessing(images, 'fromImage', userId, dataSource.id
                const job = await this.documentQueue.add(
                    'fromImage',
                    {
                        path: filePath,
                        originalname: fileName,
                        mimeType: exportMimeType,
                        userId,
                        dataSourceId: dataSource.id
                    },
                    {
                        attempts: 1,
                        backoff: { delay: 2000, type: 'fixed' },
                        removeOnComplete: true
                    }
                );
            }
        } else {
            const dataSource = await this.dataSource.create({
                projectId,
                userId,
                title: fileName,
                fileId: fileId,
                pageToken: startPageToken,
                lastRevisionId: fileMetadata.data.headRevisionId
            });

            if (
                exportMimeType == 'application/pdf' ||
                exportMimeType ==
                    'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
                exportMimeType ==
                    'application/vnd.openxmlformats-officedocument.presentationml.presentation'
            ) {
                const job = await this.documentQueue.add(
                    'fromFile',
                    {
                        path: filePath,
                        originalname: fileName,
                        mimeType: exportMimeType,
                        userId,
                        dataSourceId: dataSource.id
                    },
                    {
                        attempts: 1,
                        backoff: { delay: 2000, type: 'fixed' },
                        removeOnComplete: true
                    }
                );
            }

            if (exportMimeType == 'png') {
                // this.queueFilesForProcessing(images, 'fromImage', userId, dataSource.id
                const job = await this.documentQueue.add(
                    'fromImage',
                    {
                        path: filePath,
                        originalname: fileName,
                        mimeType: exportMimeType,
                        userId,
                        dataSourceId: dataSource.id
                    },
                    {
                        attempts: 1,
                        backoff: { delay: 2000, type: 'fixed' },
                        removeOnComplete: true
                    }
                );
            }
        }

        const channelId = `drive-notification-${userId}-${Date.now()}`;

        // Set expiration to 1 day (86400 seconds) as per Google's limitations for files resource
        const expirationTime = Math.floor(Date.now() / 1000) + 86400;
        const expirationDate = new Date(expirationTime * 1000);

        const resWatch = drive.changes.watch({
            supportsAllDrives: true,
            supportsTeamDrives: true, // This seems to be necessary even though it's deprecated. If not provided explicitly, it seems to be set as `false` under the hood. NodeJS lib's bug?
            pageToken: startPageToken,
            requestBody: {
                kind: 'api#channel',
                id: channelId,
                resourceId: fileId,
                type: 'web_hook',
                address: `${process.env.SERVER_URL}/api/drive/google-drive/webhook/${projectId}`,
                expiration: String(expirationTime * 1000) // Convert to milliseconds
            }
        });

        console.log('@resWatch', resWatch);

        // Store the channel information in the database
        await this.driveChannel.create({
            projectId,
            channelId,
            userId,
            resourceId: fileId,
            expiration: expirationDate
        });

        return { fileName, filePath };
    }

    private async regularFiles(
        drive: drive_v3.Drive,
        fileId: string,
        filePath: string,
        fileMetaData: any,
        projectId: string,
        userId: string,
        fileName: string,
        mimeType: string | null | undefined
    ) {
        try {
            const response = await drive.files.get(
                {
                    fileId: fileId,
                    alt: 'media'
                },
                {
                    responseType: 'stream'
                }
            );

            const writer = fs.createWriteStream(filePath);

            pipelineAsync(response.data, writer);

            const startPageTokenRes = await drive.changes.getStartPageToken({});

            const startPageToken = startPageTokenRes.data.startPageToken;

            if (startPageToken == null) {
                throw new Error('startPageToken is unexpectedly null');
            }

            console.log('fileMetaData', fileMetaData.data);

            const dataSource = await this.dataSource.create({
                projectId,
                userId,
                title: fileName,
                fileId: fileId,
                pageToken: startPageToken,
                lastRevisionId: fileMetaData.data.headRevisionId
            });

            if (
                mimeType == 'application/pdf' ||
                mimeType ==
                    'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
                mimeType ==
                    'application/vnd.openxmlformats-officedocument.presentationml.presentation'
            ) {
                const job = await this.documentQueue.add(
                    'fromFile',
                    {
                        path: filePath,
                        originalname: fileName,
                        mimeType: mimeType,
                        userId,
                        dataSourceId: dataSource.id
                    },
                    {
                        attempts: 1,
                        backoff: { delay: 2000, type: 'fixed' },
                        removeOnComplete: true
                    }
                );
            }

            if (mimeType == 'png') {
                const job = await this.documentQueue.add(
                    'fromImage',
                    {
                        path: filePath,
                        originalname: fileName,
                        mimeType: mimeType,
                        userId,
                        dataSourceId: dataSource.id
                    },
                    {
                        attempts: 1,
                        backoff: { delay: 2000, type: 'fixed' },
                        removeOnComplete: true
                    }
                );
            }

            const channelId = `drive-notification-${userId}-${Date.now()}`;

            // Set expiration to 1 day (86400 seconds) as per Google's limitations for files resource
            const expirationTime = Math.floor(Date.now() / 1000) + 86400;
            const expirationDate = new Date(expirationTime * 1000);

            const resWatch = drive.changes.watch({
                supportsAllDrives: true,
                supportsTeamDrives: true, // This seems to be necessary even though it's deprecated. If not provided explicitly, it seems to be set as `false` under the hood. NodeJS lib's bug?
                pageToken: startPageToken,
                requestBody: {
                    kind: 'api#channel',
                    id: channelId,
                    resourceId: fileId,
                    type: 'web_hook',
                    address: `${process.env.SERVER_URL}/api/drive/google-drive/webhook/${projectId}`,
                    expiration: String(expirationTime * 1000) // Convert to milliseconds
                }
            });

            console.log('@resWatch', resWatch);

            // Store the channel information in the database
            await this.driveChannel.create({
                projectId,
                channelId,
                userId: userId,
                resourceId: fileId,
                expiration: expirationDate
            });
        } catch (downloadError) {
            console.error('Error downloading file:', downloadError);

            if (fs.existsSync(filePath)) {
                // Remove partial file if download failed
                fs.unlinkSync(filePath);
            }

            throw downloadError;
        }
    }

    async googleDriveWebhook(headers: any, projectId: string) {
        try {
            const channelId = headers['x-goog-channel-id'];
            const resourceState = headers['x-goog-resource-state'];
            const resourceId = headers['x-goog-resource-id'];
            const channelExpiration = headers['x-goog-channel-expiration'];

            // token

            console.log(
                `Received notification for channel ${channelId}, state: ${resourceState}`
            );

            // find channel id in db
            const channel = await this.driveChannel.findOne({
                where: { channelId, projectId }
            });

            if (!channel) {
                throw new NotFoundException('drive channel not found', {
                    cause: new Error(),
                    description: 'drive channel not found'
                });
            }

            // Update the expiration date if provided in the headers
            if (channelExpiration) {
                const expirationDate =
                    this.parseExpirationDate(channelExpiration);
                if (
                    expirationDate &&
                    (!channel.expiration ||
                        channel.expiration.getTime() !==
                            expirationDate.getTime())
                ) {
                    await channel.update({ expiration: expirationDate });
                    console.log(
                        `Updated expiration for channel ${channelId} to ${expirationDate}`
                    );
                }
            }

            // Store resourceId if it's not already set
            if (resourceId && !channel.resourceId) {
                await channel.update({ resourceId });
                console.log(
                    `Updated resourceId for channel ${channelId} to ${resourceId}`
                );
            }

            // Valid states: sync, add, update, remove, trash, untrash, change
            if (['update', 'change'].includes(resourceState)) {
                // Add job to BullMQ queue
                this.driveQueue.add(
                    'drive',
                    {
                        userId: channel.userId,
                        channelId,
                        resourceId,
                        projectId,
                        resourceState,
                        receivedAt: new Date().toISOString()
                    },
                    {
                        // Set job options for reliability
                        attempts: 1,
                        delay: 8000,
                        backoff: {
                            type: 'exponential',
                            delay: 5000
                        }
                    }
                );

                console.log(
                    `Published notification to queue for user ${channel.userId}`
                );
            }
        } catch (error) {
            console.log(error);

            throw error;
        }
    }

    private parseExpirationDate(expirationHeader) {
        if (!expirationHeader) return null;
        return new Date(expirationHeader);
    }

    async getTokenOrRefresh(userId: string, projectId: string) {
        try {
            const driveToken = await this.token.findOne({
                where: { userId, type: 'drive', projectId: projectId }
            });

            if (!driveToken) {
                throw new NotFoundException(
                    'drive token not found',
                    'Drive token was not found this means user has not integrated drive'
                );
            }

            // Check if token is expired
            const tokenExpiry = new Date(driveToken.expiryDate);
            const now = new Date();

            if (tokenExpiry <= now) {
                const oauth2Client =
                    await this.googleAuthService.getDriveClient({
                        refresh_token: driveToken.refreshToken
                    });

                const { credentials } = await oauth2Client.refreshAccessToken();

                if (!credentials.access_token) {
                    throw new NotFoundException('Access token not found');
                }

                if (!credentials.expiry_date) {
                    throw new NotFoundException('Access token not found');
                }

                driveToken.accessToken = credentials.access_token;
                driveToken.expiryDate = new Date(credentials.expiry_date);
                driveToken.save();

                return credentials;
            } else {
                return {
                    access_token: driveToken.accessToken,
                    refresh_token: driveToken.refreshToken,
                    scope: 'https://www.googleapis.com/auth/drive.readonly',
                    token_type: 'Bearer',
                    expiry_date: driveToken.expiry_date
                };
            }
        } catch (error) {
            console.log(error);
            throw error;
        }
    }
}
