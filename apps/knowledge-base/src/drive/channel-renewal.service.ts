import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectModel } from '@nestjs/sequelize';
import { DriveChannel } from '../models/drive-channel.model';
import { Token } from '../models/token.model';
import { DataSource } from '../models/dataSource.model';
import { Op } from 'sequelize';
import { google } from 'googleapis';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class ChannelRenewalService {
    private readonly logger = new Logger(ChannelRenewalService.name);
    private oauth2Client: any;

    constructor(
        @InjectModel(DriveChannel)
        private driveChannelModel: typeof DriveChannel,
        @InjectModel(Token)
        private tokenModel: typeof Token,
        @InjectModel(DataSource)
        private dataSourceModel: typeof DataSource,
        private configService: ConfigService
    ) {
        const CLIENT_ID = this.configService.get('GOOGLE_DRIVE_CLIENT_ID');
        const CLIENT_SECRET = this.configService.get(
            'GOOGLE_DRIVE_CLIENT_SECRET'
        );
        const REDIRECT_URI = `${this.configService.get('SERVER_URL')}/api/drive/auth/callback`;

        this.oauth2Client = new google.auth.OAuth2(
            CLIENT_ID,
            CLIENT_SECRET,
            REDIRECT_URI
        );
    }

    @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
    async processChannelRenewals() {
        this.logger.log('Starting Drive notification channel renewal check...');

        try {
            const expirationThreshold = new Date(
                Date.now() + 24 * 60 * 60 * 1000
            );

            const expiringChannels = await this.driveChannelModel.findAll({
                where: {
                    expiration: {
                        [Op.lt]: expirationThreshold
                    }
                }
            });

            if (!expiringChannels || expiringChannels.length === 0) {
                this.logger.log('No channels need renewal at this time');
                return { message: 'No channels need renewal', renewedCount: 0 };
            }

            this.logger.log(
                `Found ${expiringChannels.length} channels needing renewal`
            );

            const channelsByUser: { [key: string]: DriveChannel[] } = {};
            expiringChannels.forEach((channel: DriveChannel) => {
                if (!channelsByUser[channel.userId]) {
                    channelsByUser[channel.userId] = [];
                }
                channelsByUser[channel.userId].push(channel);
            });

            let totalRenewed = 0;
            const results: any[] = [];

            for (const userId in channelsByUser) {
                const userChannels = channelsByUser[userId];

                const token = await this.getValidTokenForUser(userId);

                if (!token) {
                    this.logger.log(
                        `No valid token found for user ${userId}, skipping ${userChannels.length} channels`
                    );
                    userChannels.forEach((channel) => {
                        results.push({
                            channelId: channel.channelId,
                            success: false,
                            error: 'No valid token found for user'
                        });
                    });
                    continue;
                }

                this.oauth2Client.setCredentials({
                    access_token: token.accessToken,
                    refresh_token: token.refreshToken
                });

                if (new Date(token.expiryDate) < new Date()) {
                    try {
                        const { credentials } =
                            await this.oauth2Client.refreshAccessToken();

                        await this.updateTokenInDatabase(userId, credentials);
                        this.oauth2Client.setCredentials(credentials);
                        this.logger.log(`Refreshed token for user ${userId}`);
                    } catch (refreshError) {
                        this.logger.error(
                            `Error refreshing token for user ${userId}:`,
                            refreshError
                        );
                        continue;
                    }
                }

                const drive = google.drive({
                    version: 'v3',
                    auth: this.oauth2Client
                });

                for (const channel of userChannels) {
                    try {
                        const resourceId =
                            channel.resourceId ||
                            (await this.getResourceIdForChannel(channel));

                        if (!resourceId) {
                            results.push({
                                channelId: channel.channelId,
                                success: false,
                                error: 'No resource ID found'
                            });
                            continue;
                        }

                        try {
                            await drive.channels.stop({
                                requestBody: {
                                    id: channel.channelId,
                                    resourceId
                                }
                            });
                        } catch (stopError: any) {
                            // Log the error but continue with renewal
                            this.logger.warn(
                                `Failed to stop channel ${channel.channelId}: ${stopError.message}`
                            );
                        }

                        const newChannelId = `drive-notification-${userId}-${Date.now()}`;

                        const response = await drive.changes.getStartPageToken(
                            {}
                        );
                        const startPageToken = response.data.startPageToken;

                        if (!startPageToken) {
                            throw new Error('Failed to get start page token');
                        }

                        const expirationTime =
                            Math.floor(Date.now() / 1000) + 86400;
                        const expirationDate = new Date(expirationTime * 1000);

                        await drive.changes.watch({
                            supportsAllDrives: true,
                            supportsTeamDrives: true,
                            pageToken: startPageToken,
                            requestBody: {
                                kind: 'api#channel',
                                id: newChannelId,
                                resourceId,
                                type: 'web_hook',
                                address: `${this.configService.get('SERVER_URL')}/api/drive/webhook/${channel.projectId}`,
                                expiration: String(expirationTime * 1000)
                            }
                        });

                        await channel.update({
                            channelId: newChannelId,
                            expiration: expirationDate,
                            resourceId
                        });

                        totalRenewed++;
                        results.push({
                            oldChannelId: channel.channelId,
                            newChannelId: newChannelId,
                            success: true,
                            expirationDate
                        });

                        this.logger.log(
                            `Successfully renewed channel ${channel.channelId} -> ${newChannelId}`
                        );
                    } catch (error) {
                        this.logger.error(
                            `Error renewing channel ${channel.channelId}:`,
                            error
                        );
                        results.push({
                            channelId: channel.channelId,
                            success: false,
                            error: error.message
                        });
                    }
                }
            }

            this.logger.log(
                `Channel renewal complete. Renewed ${totalRenewed} of ${expiringChannels.length} channels`
            );

            return {
                message: `Renewed ${totalRenewed} of ${expiringChannels.length} notification channels`,
                renewedCount: totalRenewed,
                totalCount: expiringChannels.length,
                results
            };
        } catch (error) {
            this.logger.error('Error in channel renewal processor:', error);
            throw error;
        }
    }

    async manualRenewal() {
        this.logger.log('Manual channel renewal triggered');
        return await this.processChannelRenewals();
    }

    private async getValidTokenForUser(userId: string): Promise<any> {
        try {
            const driveToken = await this.tokenModel.findOne({
                where: { userId, type: 'drive' }
            });

            if (!driveToken) {
                this.logger.warn(`No drive token found for user ${userId}`);
                return null;
            }

            return {
                accessToken: driveToken.accessToken,
                refreshToken: driveToken.refreshToken,
                expiryDate: driveToken.expiryDate,
                expiry_date: driveToken.expiry_date
            };
        } catch (error) {
            this.logger.error(
                `Error retrieving token for user ${userId}:`,
                error
            );
            return null;
        }
    }

    private async updateTokenInDatabase(
        userId: string,
        credentials: any
    ): Promise<void> {
        try {
            await this.tokenModel.update(
                {
                    accessToken: credentials.access_token,
                    expiryDate: new Date(credentials.expiry_date),
                    expiry_date: credentials.expiry_date
                },
                {
                    where: { userId, type: 'drive' }
                }
            );
            this.logger.log(`Updated token for user ${userId}`);
        } catch (error) {
            this.logger.error(
                `Error updating token for user ${userId}:`,
                error
            );
            throw error;
        }
    }

    private async getResourceIdForChannel(
        channel: DriveChannel
    ): Promise<string | null> {
        try {
            // First check if resourceId is already stored on the channel
            if (channel.resourceId) {
                return channel.resourceId;
            }

            // Otherwise, try to find it from data sources
            const dataSource = await this.dataSourceModel.findOne({
                where: {
                    userId: channel.userId,
                    projectId: channel.projectId,
                    fileId: { [Op.ne]: null }
                }
            });

            if (dataSource && dataSource.fileId) {
                return dataSource.fileId;
            }

            this.logger.warn(
                `No resource ID found for channel ${channel.channelId}`
            );
            return null;
        } catch (error) {
            this.logger.error(
                `Error retrieving resource ID for channel ${channel.channelId}:`,
                error
            );
            return null;
        }
    }
}
