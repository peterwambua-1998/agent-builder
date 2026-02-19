import { InjectModel } from '@nestjs/sequelize';
import { OutlookSubscriber } from '../models';
import { OutlookAuthService } from './outlook-auth.service';
import { Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron } from '@nestjs/schedule';
import { OutlookMailService } from './outlook.mail.service';
import { OnEvent } from '@nestjs/event-emitter';
import { ClientProxy } from '@nestjs/microservices';
import { AdminCredentialsService } from '../../utils/admin-credentials.service';

@Injectable()
export class OutlookSubscriptionService {
    private readonly logger = new Logger(OutlookSubscriptionService.name);

    constructor(
        private readonly outlookAuth: OutlookAuthService,
        private readonly outlookMail: OutlookMailService,
        @InjectModel(OutlookSubscriber)
        private outlookSubscriberModel: typeof OutlookSubscriber,
        @Inject('ADMIN_SERVICE') private readonly adminClient: ClientProxy,
        private readonly adminservice: AdminCredentialsService,

        private configService: ConfigService
    ) {}

    @OnEvent('outlook.signIn')
    async createMailWebhook(payload: { email: string; userId: string }) {
        const { email } = payload;
        let client: any;
        let webhookUrl: string;
        let response: any;
        let created: string;
        try {
            [client, webhookUrl] = await Promise.all([
                this.outlookAuth.getGraphClient(email),
                this.getOutLookWebhook('outlook_mail_webhook')
            ]);
            const clientState = Math.random().toString(36).substring(2, 15);
            const subscription = {
                changeType: 'created',
                notificationUrl: webhookUrl,
                resource: "/me/mailFolders('Inbox')/messages",
                expirationDateTime: new Date(
                    Date.now() + 2 * 60 * 60 * 1000
                ).toISOString(),
                clientState
            };
            try {
                await this.deleteAllSubscriptionsForUser(client);
            } catch (err) {
                this.logger?.error(
                    {
                        operation: 'deleteAllSubscriptionsForUser',
                        email,
                        error: err?.message
                    },
                    'Failed to delete old subscriptions'
                );
                // continue, not fatal
            }
            response = await client.api('/subscriptions').post(subscription);
            created = await this.saveWebhook(
                email,
                response.id,
                response.expirationDateTime,
                payload.userId
            );
            this.logger?.log(
                { operation: 'createMailWebhook', email, result: created },
                `Subscription ${created}`
            );
            return response;
        } catch (error: any) {
            this.logger?.error(
                {
                    operation: 'createMailWebhook',
                    email,
                    error: error?.message,
                    stack: error?.stack
                },
                'Failed to create mail webhook'
            );
            throw error;
        }
    }

    async renewSubscription(
        subscriptionId: string,
        userEmail: string
    ): Promise<any> {
        const client = await this.outlookAuth.getGraphClient(userEmail);
        const newExpiration = new Date(
            Date.now() + 2 * 60 * 60 * 1000
        ).toISOString();

        return client.api(`/subscriptions/${subscriptionId}`).patch({
            expirationDateTime: newExpiration
        });
    }
    //CronJob once a day to renew all subscriptions
    @Cron('0 2 * * *')
    async autoRenewSubscription() {
        const allSubs = await this.outlookSubscriberModel.findAll();
        for (const sub of allSubs) {
            await this.renewSubscription(sub.subscriptionId, sub.email);
        }
    }

    async handleWebHookNotification(data: any) {
        console.log(
            '📩 Incoming mail notification:',
            JSON.stringify(data, null, 2)
        );

        if (data.value && data.value.length > 0) {
            for (const notification of data.value) {
                const messageId = notification.resourceData?.id;
                const userEmail = await this.findUserBySubscription(
                    notification.subscriptionId
                );

                if (messageId && userEmail) {
                    // 🔥 Use your readEmail method to fetch full message
                    const message = await this.outlookMail.readEmail(
                        messageId,
                        userEmail
                    );
                    console.log('📨 Full Email:', {
                        subject: message.subject,
                        from: message.from?.emailAddress?.address,
                        bodyPreview: message.bodyPreview
                    });

                    // 👉 TODO: forward to microservice, save in DB, etc.
                }
            }
        }

        return { status: 'ok' };
    }

    async revokeSubscription(
        email: string,
        subscriberId?: string
    ): Promise<string> {
        const client = await this.outlookAuth.getGraphClient(email);

        if (!subscriberId) {
            const subscriber = await this.outlookSubscriberModel.findOne({
                where: { email }
            });
            if (!subscriber) {
                throw new Error(`No subscription found for ${email}`);
            }
            subscriberId = subscriber.subscriptionId;
            console.log('the id is .............', subscriberId);
        }

        try {
            await client.api(`/subscriptions/${subscriberId}`).delete();
        } catch (err: any) {
            // Ignore "Not Found" errors (subscription may already be expired/deleted)
            if (err.statusCode !== 404) {
                throw err;
            }
        }

        // Remove from DB regardless of whether Graph deletion succeeds
        await this.outlookSubscriberModel.destroy({ where: { email } });

        return 'Success';
    }

    async revokeSubByUserId(userid: string) {
        const subscriber = await this.outlookSubscriberModel.findOne({
            where: { userId: userid }
        });
        if (!subscriber) return null;
        return await this.revokeSubscription(
            subscriber.email,
            subscriber.subscriptionId
        );
    }

    @OnEvent('outlook.logout')
    async handleLogoutEvent(payload: { userEmail: string }) {
        await this.revokeSubscription(payload.userEmail);
    }

    async saveWebhook(
        email: string,
        subscriptionId: string,
        expiration: string,
        userId: string
    ) {
        const existing = await this.outlookSubscriberModel.findOne({
            where: { email }
        });
        if (existing) {
            await existing.update({ subscriptionId, expiration, userId });
            return 'updated';
        } else {
            await this.outlookSubscriberModel.create({
                email: email,
                subscriptionId: subscriptionId,
                expiration: expiration,
                userId: userId
            } as any);
            return 'created';
        }
    }

    private async deleteAllSubscriptionsForUser(client: any) {
        const subs = await client.api('/subscriptions').get();

        if (subs.value && subs.value.length > 0) {
            const deletionPromises = subs.value.map((sub: any) =>
                client.api(`/subscriptions/${sub.id}`).delete()
            );

            await Promise.all(deletionPromises);
        }
    }

    async findUserBySubscription(subscriptionId: string) {
        const record = await this.outlookSubscriberModel.findOne({
            where: { subscriptionId }
        });

        if (!record) {
            throw new Error(`Subscription with ID ${subscriptionId} not found`);
        }

        return record.email;
    }

    async getOutLookWebhook(event: string) {
        const result = await this.adminservice.getWebhookByEventType(
            this.adminClient,
            event
        );
        if (!result || !result.endpointUrl) {
            throw new NotFoundException('No Outlook webhook set');
        }
        return result.endpointUrl;
    }
}
