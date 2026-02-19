import { Injectable } from '@nestjs/common';
import { TelegramClient } from 'telegram';
import { NewMessage, NewMessageEvent } from 'telegram/events';

@Injectable()
export class TelegramEventService {
    private handlers = new Map<
        TelegramClient,
        {
            handler: (event: NewMessageEvent) => Promise<void>;
            filter: NewMessage;
        }
    >();

    async listenForMessages(client: TelegramClient): Promise<void> {
        const existing = this.handlers.get(client);
        if (existing) {
            client.removeEventHandler(existing.handler, existing.filter);
            this.handlers.delete(client);
        }
        const handler = this.handlerNewMessage.bind(this);
        const filter = new NewMessage({});
        client.addEventHandler(handler, filter);
        this.handlers.set(client, { handler, filter }); // store both for later removal
    }

    async stopListening(client: TelegramClient): Promise<void> {
        const entry = this.handlers.get(client);
        if (entry) {
            client.removeEventHandler(entry.handler, entry.filter);
            this.handlers.delete(client);
        }
    }

    private async handlerNewMessage(event: NewMessageEvent) {
        const sender = await event.message.getSender();
        let senderName = 'Unknown';

        if (sender) {
            if ('firstName' in sender) {
                senderName =
                    sender.firstName +
                    (sender.lastName ? ` ${sender.lastName}` : '');
            } else if ('title' in sender) {
                senderName = sender.title;
            }
        }

        const messageText = event.message.text;
        console.log(`New message from ${senderName}: ${messageText}`);
    }
}
