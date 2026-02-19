import { Processor, WorkerHost } from '@nestjs/bullmq';
import { DriveService } from './drive.service';
import { Injectable } from '@nestjs/common';
import { Job } from 'bullmq';
import { KnowledgeBaseService } from '../knowledge-base.service';
import { OAuth2Client } from 'google-auth-library';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/sequelize';
import { Token } from '../models/token.model';
import { PageToken } from '../models/pagetoken.model';
import { google } from 'googleapis';
import { DataSource } from '../models/dataSource.model';

@Processor('drive')
@Injectable()
export class DriveProcessor extends WorkerHost {
    private oauth2Client: OAuth2Client;

    constructor(
        private configService: ConfigService,
        private driveService: DriveService,
        @InjectModel(Token) private tokenModel: typeof Token,
        @InjectModel(DataSource) private dataSourceModel: typeof DataSource,
        @InjectModel(PageToken) private pageTokenModel: typeof PageToken
    ) {
        super();
        this.oauth2Client = new OAuth2Client(
            this.configService.get('GOOGLE_DRIVE_CLIENT_ID'),
            this.configService.get('GOOGLE_DRIVE_CLIENT_SECRET'),
            `${this.configService.get('SERVER_URL')}/api/drive/auth/callback`
        );
    }

    async process(job: Job) {
        const { userId, projectId } = job.data;

        const pageTokenRecord = await this.pageTokenModel.findOne({
            where: { userId }
        });

        console.log('pageToken==', pageTokenRecord);

        if (!pageTokenRecord) {
            throw new Error(`datasource with fileId: not found`);
        }

        // check if token is expired
        const driveCredentials = await this.getDriveCredentials(
            userId,
            projectId
        );

        this.oauth2Client.setCredentials(driveCredentials);

        const drive = google.drive({ version: 'v3', auth: this.oauth2Client });

        const pageToken = pageTokenRecord.token;

        const knowledgeFiles = await this.dataSourceModel.findAll({
            where: { userId: userId }
        });

        const knowledgeFileMap = {};
        knowledgeFiles.forEach((file) => {
            knowledgeFileMap[file.fileId] = file;
        });

        const response = await drive.changes.list({
            pageToken: pageToken,
            spaces: 'drive',
            fields: 'changes(fileId,file(id,name,mimeType,modifiedTime,headRevisionId)),nextPageToken,newStartPageToken'
        });

        const changes = response.data.changes || [];

        for (const change of changes) {
            if (change.fileId && knowledgeFileMap[change.fileId]) {
                const dataSource = knowledgeFileMap[change.fileId];
                if (dataSource) {
                    const d: {
                        dataSource: DataSource;
                        fileId: string;
                        userId: string;
                        tokens: any;
                        projectId: string;
                    } = {
                        fileId: change.fileId,
                        userId,
                        dataSource: dataSource,
                        tokens: driveCredentials,
                        projectId
                    };
                    await this.handleDriveChanges(d);
                }
                console.log(
                    `Content changed for file ${change.fileId}, queuing for processing`
                );
            }
        }

        console.log('done');
        return { success: true };
    }

    async handleDriveChanges(data: any) {
        console.log('process changes jon data==', data);
        const { fileId, userId, dataSource, tokens, projectId } = data;

        await this.driveService.downloadFile(
            fileId,
            projectId,
            userId,
            tokens,
            dataSource
        );
        // await dataSource.update({ ...dataSource, status: 'processed' })
    }

    async getDriveCredentials(userId: string, projectId: string) {
        const driveToken = await this.tokenModel.findOne({
            where: { userId, type: 'drive', projectId }
        });

        if (!driveToken) {
            throw new Error('Google drive not authorized');
        }

        const tokenExpiry = new Date(driveToken.expiryDate);
        const now = new Date();

        if (tokenExpiry <= now) {
            this.oauth2Client.setCredentials({
                refresh_token: driveToken.refreshToken
            });

            const { credentials } =
                await this.oauth2Client.refreshAccessToken();
            if (!credentials.access_token) {
                throw new Error('drive request has not token');
            }
            const d = String(credentials.expiry_date);
            // Update token in database
            driveToken.accessToken = credentials.access_token;
            driveToken.expiryDate = new Date(d);
            driveToken.save();
            // Update token in database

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
    }
}
