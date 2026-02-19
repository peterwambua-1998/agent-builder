import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { TelegramModels } from '../telegram.model';
import { Attributes } from 'sequelize';
import { Api, TelegramClient } from 'telegram';
import { OnEvent } from '@nestjs/event-emitter';
import { TelegramEventService } from './telegram-event.service';
import { TelegramClientService } from './telegram.service';

@Injectable()
export class TelegramSessionService {
    constructor(
        @InjectModel(TelegramModels)
        private readonly telegramModel: typeof TelegramModels,
        private readonly telegramEvent: TelegramEventService,
        private readonly telegramclient: TelegramClientService
    ) { }
    async getSession(phoneNumber: string, userId: string): Promise<string> {
        // (Removed debug logging that fetched and printed all sessions)

        const session = await this.telegramModel.findOne({
            where: { phoneNumber, userId }
        });

        if (!session) {
            throw new Error(
                `No session found for phone number: ${phoneNumber}, user id: ${userId}`
            );
        }

        return session.session;
    }

    @OnEvent('telegram.session.created')
    async handleSessionCreatedEvent(payload: {
        phoneNumber: string;
        session: string;
        userId: string;
        client: TelegramClient;
    }) {
        const { phoneNumber, session, userId, client } = payload;
        await Promise.all([
            this.saveSessionToDatabase(phoneNumber, session, userId),
            this.telegramEvent.listenForMessages(client)
        ]);
    }

    /**
     * Helper: Save session to database
     */
    async saveSessionToDatabase(
        phoneNumber: string,
        session: string,
        userId: string
    ) {
        const [existingSession, created] =
            await this.telegramModel.findOrCreate({
                where: { phoneNumber },
                defaults: { session, userId } as Attributes<TelegramModels>
            });

        if (!created) {
            // 🔁 If the record already exists, update session
            await existingSession.update({ session });
        }
        console.log('saved to session  1111111111111111111111111111111');
        return existingSession;
    }

    async deleteSession(phoneNumber: string, userId: string): Promise<void> {
        console.log(userId, 444444444444444444444444444444444444444);
        const session = await this.telegramModel.findOne({
            where: { phoneNumber, userId }
        });

        if (!session) {
            throw new Error(
                `No session found for phone number: ${phoneNumber}`
            );
        }

        await session.destroy();
    }

    async findAllMyAccounts(userId: string) {
        // Missing `.findAll` — should call the model method
        return await this.telegramModel.findAll({ where: { userId } });
    }

    async checkStatus(telegramAccount: any) {
        try {
            // Assuming telegramAccount.session contains the saved session data
            const client = await this.telegramclient.getClient(
                telegramAccount.session
            );
            const me = await client.getMe();

            return {
                connected: true,
                message: 'Telegram integration active',
                username: me?.username || telegramAccount.displayName
            };
        } catch (error: any) {
            console.error('❌ Telegram status check failed:', error.message);

            return {
                connected: false,
                message: 'Telegram session invalid or expired',
                error: error.message,
                username: telegramAccount.displayName
            };
        }
    }

    async checkTheStatusOfAllMyAccounts(userId: string) {
        const allAccounts = await this.findAllMyAccounts(userId);

        if (!allAccounts || allAccounts.length === 0) {
            return [
                {
                    connected: false,
                    message: 'No telegram accounts found for this user.'
                }
            ];
        }

        // Run checks concurrently
        const results = await Promise.all(
            allAccounts.map(async (account) => {
                const status = await this.checkStatus(account);
                return {
                    username: account.phoneNumber,
                    connected: status.connected,
                    message: status.message,
                    ...(status.error && { error: status.error })
                };
            })
        );

        return results;
    }

    normalizePhone(phone: string) {
        phone = phone.trim();
        if (!phone.startsWith('+')) {
            phone = '+' + phone;
        }
        return phone;
    }


    async logOut(phoneNumber: string, userId: string): Promise<string> {
        const session = await this.getSession(phoneNumber, userId); // your session logic
        const client = await this.telegramclient.getClient(session);

        client
            .invoke(new Api.auth.LogOut())
            .catch((error) => {
                console.log('Failed to logout:', error);
            });

        await this.deleteSession(phoneNumber, userId);
        await this.telegramEvent.stopListening(client);
        return `User of ${phoneNumber} logout `;
    }

}
