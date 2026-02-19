// handle gmail wactch services
import { Inject, Injectable, Logger } from '@nestjs/common';
import { GmailService } from './gmail.service';
import { GoogleAuthNdAuthZ } from '../../auth/google-auth.service';
import { GoogleServices } from '../../google.services';
import { UserEmailDto } from '../../dto/google.dto';
import { OnEvent } from '@nestjs/event-emitter';
import { InjectModel } from '@nestjs/sequelize';
import { GmailUser } from '../gmail.model';
import { Cron } from '@nestjs/schedule';
import { ClientProxy } from '@nestjs/microservices';
import { AdminCredentialsService } from 'apps/integrations/src/utils/admin-credentials.service';

@Injectable()
export class GmailWatchService {
    private readonly logger = new Logger(GmailWatchService.name);
    private readonly slug = 'gmail';

    constructor(
        private readonly gmailService: GmailService,
        private readonly googleAuthService: GoogleAuthNdAuthZ,
        private readonly googleServices: GoogleServices,
        @Inject('ADMIN_SERVICE') private readonly adminClient: ClientProxy,
        private readonly adminservice: AdminCredentialsService,
        @InjectModel(GmailUser)
        private readonly gmailUser: typeof GmailUser
    ) {}

    async checkGmailCredentials(gmail: string) {
        try {
            return await this.gmailUser.findOne({
                where: { gmail: gmail }
            });
        } catch (error) {
            throw error;
        }
    }

    async logoutGmailUser(userId: string): Promise<string> {
        const result = await this.googleServices.findGoogleUserById(
            userId,
            this.slug
        );

        try {
            await this.stopWatch({ email: result.email });
        } catch (error) {
            this.logger.error('Failed to stop watch', error);
        }

        try {
            const results = await Promise.allSettled([
                this.googleAuthService.revokeUserToken(userId, this.slug),
                this.deleteGmailHistoryId(result.email)
            ]);
            const rejected = results.filter((r) => r.status === 'rejected');
            if (rejected.length > 0) {
                throw new Error(rejected.map((r) => r.reason).join(', '));
            }
            return 'Token revoked successfully';
        } catch (error) {
            this.logger.error('Failed to revoke token', error);
            throw new Error('Failed to revoke token');
        }
    }

    //set watch on a user
    async setWatch(userEmail: UserEmailDto) {
        const [gmailClient, topic] = await Promise.all([
            this.gmailService.getGmailClient(userEmail),
            this.getGooglePubSubTopic('google_pub_sub_topic')
        ]);
        const labelIds = ['INBOX'];
        const watchRequest = {
            labelIds,
            topicName: topic
        };

        try {
            const res = await gmailClient.users.watch({
                userId: 'me',
                requestBody: watchRequest
            });

            await this.saveOrUpdateHistoryId(
                userEmail.email,
                res.data.historyId ?? '',
                res.data.expiration ?? ''
            );

            console.log(res.data, 'watch response');
            this.logger.log(`Watch set for ${userEmail.email}`);
        } catch (error) {
            this.logger.error('Failed to set watch', error);
            throw new Error('Failed to set watch');
        }
    }

    @OnEvent('gmail.watchSet')
    async checkWatchStatus(payload: { email: string }) {
        return await this.setWatch(payload);
    }

    // stop watch on a user
    async stopWatch(userEmail: UserEmailDto) {
        const gmailClient = await this.gmailService.getGmailClient(userEmail);
        try {
            await gmailClient.users.stop({
                userId: 'me'
            });
            this.logger.log(`Watch stopped for ${userEmail.email}`);
        } catch (error) {
            this.logger.error('Failed to stop watch', error);
            throw new Error('Failed to stop watch');
        }
    }
    // delete user historyId
    async deleteGmailHistoryId(email: string) {
        const gmailUser = await this.gmailUser.findOne({
            where: { gmail: email }
        });
        if (gmailUser) {
            await this.gmailUser.destroy({ where: { gmail: email } });
        }
    }

    @Cron('0 */3 * * *')
    async renewWatchesForAllUsers() {
        const users = await this.getAllGmailUsers();
        const now = Date.now();

        for (const user of users) {
            if (user.expiration) {
                const expiration = Number(user.expiration);

                // If expiration is within next 24 hours
                if (expiration - now < 24 * 60 * 60 * 1000) {
                    try {
                        await this.setWatch({ email: user.gmail });
                        this.logger.log(`✅ Renewed watch for ${user.gmail}`);
                    } catch (err) {
                        this.logger.error(
                            `❌ Failed to renew watch for ${user.gmail}`,
                            err.stack
                        );
                    }
                }
            }
        }
    }

    async getAllGmailUsers() {
        return await this.gmailUser.findAll();
    }

    // saveorUpdate
    async saveOrUpdateHistoryId(
        email: string,
        historyId: string,
        expiration: string
    ) {
        const existing = await this.getGmailHistoryId(email);
        if (existing) {
            await this.updateGmailHistory(email, historyId, expiration);
        } else {
            await this.saveGmailHistory2Db(email, historyId, expiration);
        }
    }

    async getGmailHistoryId(email: string) {
        const user = await this.gmailUser.findOne({ where: { gmail: email } });
        if (!user) return null;
        return user.historyId;
    }

    // receive Pub/Sub push messages
    async receivePushMessage(message: any) {
        const buffer = Buffer.from(message.data, 'base64');
        const decoded = JSON.parse(buffer.toString());

        const newHistoryId = decoded.historyId;
        const oldHistoryId = await this.getGmailHistoryId(decoded.emailAddress);
        if (!oldHistoryId) {
            const [_, latestGmail] = await Promise.all([
                this.saveGmailHistory2Db(decoded.emailAddress, newHistoryId),
                this.getLatestEmails(newHistoryId, decoded.emailAddress)
            ]);
            return latestGmail;
        }
        if (BigInt(newHistoryId) > BigInt(oldHistoryId)) {
            const [_, latestGmail] = await Promise.all([
                this.updateGmailHistory(decoded.emailAddress, newHistoryId),
                this.getLatestEmails(String(oldHistoryId), decoded.emailAddress)
            ]);
            console.log(latestGmail, 22222222222);
            return latestGmail;
        }
    }

    async getLatestEmails(
        startHistoryId: string,
        userEmail: string
    ): Promise<any[]> {
        const gmail = await this.gmailService.getGmailClient({
            email: userEmail
        });

        // Get history of changes since the given historyId
        const historyResponse = await gmail.users.history.list({
            userId: 'me',
            startHistoryId,
            historyTypes: ['messageAdded']
        });

        const messages: any[] = [];

        if (historyResponse.data.history) {
            for (const history of historyResponse.data.history) {
                if (history.messagesAdded) {
                    for (const msg of history.messagesAdded) {
                        messages.push(msg.message);
                    }
                }
            }
        }

        return messages;
    }

    async saveGmailHistory2Db(
        email: string,
        historyId: string,
        expiration?: string
    ) {
        await this.gmailUser.create({ gmail: email, historyId, expiration });
    }

    async updateGmailHistory(
        email: string,
        historyId: string,
        expiration?: string
    ) {
        await this.gmailUser.update(
            { historyId, expiration },
            { where: { gmail: email } }
        );
    }

    async getGooglePubSubTopic(event: string) {
        const result = await this.adminservice.getWebhookByEventType(
            this.adminClient,
            event
        );
        if (!result || !result.endpointUrl) {
            throw new Error('No Pub sub topic set');
        }
        return result.endpointUrl;
    }
}
