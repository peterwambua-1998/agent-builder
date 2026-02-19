import { Injectable, Logger } from '@nestjs/common';
import bigInt from 'big-integer';
import { Api } from 'telegram';
import { TelegramAuthService } from './telegram-auth.services';

@Injectable()
export class TelegramMessageService {
    private readonly logger = new Logger(TelegramMessageService.name);

    constructor(private readonly telegramAuthService: TelegramAuthService) {}

    async getRecentMessagesByPhone(
        phoneNumber: string,
        userId: string
    ): Promise<string> {
        try {
            const client =
                await this.telegramAuthService.getTelegramClientByUserId(
                    phoneNumber,
                    userId
                );
            this.logger.log(
                'Session is authorized. Fetching recent messages...'
            );
            const messages: string[] = [];
            for await (const msg of client.iterMessages('me', { limit: 5 })) {
                messages.push(msg.message || '[Empty message]');
            }
            return messages.join('\n');
        } catch (error) {
            this.handleError('getRecentMessagesByPhone', error);
        }
    }

    async getAllMessages(
        phoneNumber: string,
        userId: string,
        chatId: number | string = 'me',
        accessHash?: number
    ) {
        try {
            const client =
                await this.telegramAuthService.getTelegramClientByUserId(
                    phoneNumber,
                    userId
                );
            this.logger.log(
                `Fetching messages from chatId: ${chatId}, accessHash: ${accessHash}`
            );
            const peer = await this.resolvePeer(client, chatId, accessHash);
            const msgs = await client.getMessages(peer, { limit: 10 });
            return msgs || [];
        } catch (error) {
            this.handleError('getAllMessages', error);
        }
    }

    async sendMessage(
        phoneNumber: string,
        message: string,
        userId: string,
        accessHash?: string
    ): Promise<string> {
        try {
            const client =
                await this.telegramAuthService.getTelegramClientByUserId(
                    phoneNumber,
                    userId
                );
            const peer = await this.getPeer(userId, accessHash);
            await client.invoke(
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
        } catch (error) {
            this.handleError('sendMessage', error);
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
            const client =
                await this.telegramAuthService.getTelegramClientByUserId(
                    phoneNumber,
                    userId
                );
            await client.sendMessage(chatId, {
                message: text,
                replyTo: messageId
            });
            this.logger.log(
                `Reply sent for phoneNumber=${phoneNumber}, userId=${userId}`
            );
            return 'Message sent successfully';
        } catch (error) {
            this.handleError('replyToMessage', error);
        }
    }

    async listChats(
        phoneNumber: string,
        userId: string
    ): Promise<{ id: string; accessHash: string | null; title: string }[]> {
        try {
            const client =
                await this.telegramAuthService.getTelegramClientByUserId(
                    phoneNumber,
                    userId
                );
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
        } catch (error) {
            this.handleError('listChats', error);
        }
    }

    private handleError(context: string, error: any): never {
        this.logger.error(`[${context}] ${error?.message}`, error?.stack);
        throw error;
    }

    private async getPeer(userId?: string, accessHash?: string) {
        if (userId && accessHash) {
            return new Api.InputPeerUser({
                userId: bigInt(userId),
                accessHash: bigInt(accessHash)
            });
        }
        return 'me';
    }

    private async resolvePeer(
        client: any,
        chatId: number | string,
        accessHash?: number
    ) {
        if (chatId === 'me') {
            return 'me';
        } else if (accessHash) {
            return new Api.InputPeerUser({
                userId: bigInt(+chatId),
                accessHash: bigInt(accessHash)
            });
        } else {
            return await client.getInputEntity(chatId);
        }
    }
}
