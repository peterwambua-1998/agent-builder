import { Injectable, Logger } from '@nestjs/common';
import bigInt from 'big-integer';
import { Api } from 'telegram';
import { TelegramSessionService } from './telegram-session.service';
import { TelegramModels } from '../telegram.model';
import { TelegramClientService } from './telegram.service';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class TelegramMessageService {
    private readonly logger = new Logger(TelegramMessageService.name);

    constructor(
        @InjectModel(TelegramModels)
        private readonly telegramModel: typeof TelegramModels,
        private readonly telegramClient: TelegramClientService,
        private readonly telegramSession: TelegramSessionService
    ) {}

    async getRecentMessagesByPhone(
        phoneNumber: string,
        userId: string
    ): Promise<string> {
        try {
            const session = await this.telegramSession.getSession(
                phoneNumber,
                userId
            );
            if (!session) throw new Error('Session not found');
            return await this.getRecentMessages(session, userId);
        } catch (err) {
            this.logger.error(
                `getRecentMessagesByPhone failed for phoneNumber=${phoneNumber}, userId=${userId}: ${err?.message}`,
                err?.stack
            );
            throw err;
        }
    }

    private async getRecentMessages(
        session: string,
        userId: string
    ): Promise<string> {
        const client = await this.telegramClient.getClient(session);
        console.log('Session is authorized. Fetching messages...');

        const messages: string[] = [];
        for await (const msg of client.iterMessages('me', { limit: 5 })) {
            messages.push(msg.message || '[Empty message]');
        }

        return messages.join('\n');
    }

    async getAllMessages(
        phoneNumber: string,
        userId: string,
        chatId: number | string = 'me',
        accessHash?: number
    ) {
        try {
            const session = await this.telegramSession.getSession(
                phoneNumber,
                userId
            );
            if (!session) throw new Error('Session not found');
            const client = await this.telegramClient.getClient(session);
            this.logger.log(
                `Fetching messages from chatId: ${chatId}, accessHash: ${accessHash}`
            );
            let peer: any;
            if (chatId === 'me') {
                peer = 'me';
            } else if (accessHash) {
                peer = new Api.InputPeerUser({
                    userId: bigInt(+chatId),
                    accessHash: bigInt(accessHash)
                });
            } else {
                peer = await client.getInputEntity(chatId);
            }
            const msgs = await client.getMessages(peer, { limit: 10 });
            return msgs || [];
        } catch (err) {
            this.logger.error(
                `getAllMessages failed for phoneNumber=${phoneNumber}, userId=${userId}: ${err?.message}`,
                err?.stack
            );
            throw err;
        }
    }

    async sendMessage(
        phoneNumber: string,
        message: string,
        userId: string,
        accessHash?: string
    ): Promise<string> {
        try {
            const session = await this.telegramSession.getSession(
                phoneNumber,
                userId
            );
            if (!session) throw new Error('Session not found');
            const client = await this.telegramClient.getClient(session);
            const peer = await this.getPeer(userId, accessHash);
            const result = await client.invoke(
                new Api.messages.SendMessage({
                    peer: peer,
                    message: message,
                    randomId: bigInt.randBetween(
                        '1000000000000',
                        '9999999999999'
                    ),
                    noWebpage: true,
                    clearDraft: true
                })
            );
            this.logger.log(
                `Message sent for phoneNumber=${phoneNumber}, userId=${userId}`
            );
            return 'Message sent successfully';
        } catch (err) {
            this.logger.error(
                `sendMessage failed for phoneNumber=${phoneNumber}, userId=${userId}: ${err?.message}`,
                err?.stack
            );
            throw err;
        }
    }

    /**
     * ✅ Reply to a specific message
     */
    async replyToMessage(
        phoneNumber: string,
        chatId: string,
        messageId: number,
        userId: string,
        text: string
    ): Promise<string> {
        try {
            const session = await this.telegramSession.getSession(
                phoneNumber,
                userId
            );
            if (!session) throw new Error('Session not found');
            const client = await this.telegramClient.getClient(session);
            await client.sendMessage(chatId, {
                message: text,
                replyTo: messageId
            });
            this.logger.log(
                `Reply sent for phoneNumber=${phoneNumber}, userId=${userId}`
            );
            return 'Message sent successfully';
        } catch (err) {
            this.logger.error(
                `replyToMessage failed for phoneNumber=${phoneNumber}, userId=${userId}: ${err?.message}`,
                err?.stack
            );
            throw err;
        }
    }

    async listChats(
        phoneNumber: string,
        userId: string
    ): Promise<{ id: string; title: string }[]> {
        try {
            const session = await this.telegramSession.getSession(
                phoneNumber,
                userId
            );
            if (!session) throw new Error('Session not found');
            const client = await this.telegramClient.getClient(session);
            const dialogs = await client.getDialogs({});
            return dialogs
                .filter((dialog) => dialog.entity !== undefined)
                .map((dialog) => {
                    const entity = dialog.entity!;
                    let title = 'Unknown';
                    if ('title' in entity && typeof entity.title === 'string') {
                        title = entity.title;
                    } else if (
                        'firstName' in entity &&
                        typeof entity.firstName === 'string'
                    ) {
                        title = `${entity.firstName} ${entity.lastName || ''}`;
                    }
                    const accessHash =
                        'accessHash' in entity
                            ? String((entity as any).accessHash)
                            : null;
                    return {
                        id: String(entity.id),
                        accessHash,
                        title
                    };
                });
        } catch (err) {
            this.logger.error(
                `listChats failed for phoneNumber=${phoneNumber}, userId=${userId}: ${err?.message}`,
                err?.stack
            );
            throw err;
        }
    }

    async hasCredentials(userId: string): Promise<any> {
        try {
            const session = await this.telegramModel.findOne({
                where: { userId }
            });
            return { status: !!session };
        } catch (err) {
            this.logger.error(
                `hasCredentials failed for userId=${userId}: ${err?.message}`,
                err?.stack
            );
            return { status: false, error: err?.message };
        }
    }

    private async getPeer(userId?: string, accessHash?: string) {
        let peer: any;

        if (userId && accessHash) {
            peer = new Api.InputPeerUser({
                userId: bigInt(userId),
                accessHash: bigInt(accessHash)
            });
        } else {
            peer = 'me';
        }

        return peer;
    }
}
