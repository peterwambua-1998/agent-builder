import { Inject, Injectable } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { AdminCredentialsService } from '../../utils/admin-credentials.service';
import { TelegramClient } from 'telegram';
import { StringSession } from 'telegram/sessions';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { LRUCache } from 'lru-cache';

@Injectable()
export class TelegramClientService {
    constructor(
        @Inject('ADMIN_SERVICE') private readonly adminClient: ClientProxy,
        private readonly adminCredentialsService: AdminCredentialsService,
        private readonly eventEmitter: EventEmitter2
    ) { }
    private clients = new LRUCache<string, TelegramClient>({
        max: 1000, // max clients
        ttl: 1000 * 60 * 10 // 5 minutes
    });

    private apiId: number;
    private apiHash: string;

    async startLogin(phoneNumber: string): Promise<string> {
        try {
            await this.setCredentialsFromAdmin();
            const stringSession = new StringSession('');
            const client = new TelegramClient(
                stringSession,
                this.apiId,
                this.apiHash,
                {
                    connectionRetries: 5
                }
            );

            await client.connect();
            this.clients.set(phoneNumber, client);

            await client.sendCode(
                {
                    apiId: this.apiId,
                    apiHash: this.apiHash
                },
                phoneNumber
            );

            return 'Code sent to Telegram';
        } catch (error) {
            console.error('Start login error:', error);
            throw new Error(`Failed to start login: ${error.message}`);
        }
    }

    /**
     * Step 2: Confirm code and save session in memory
     */
    async confirmCode(
        phoneNumber: string,
        code: string,
        userId: string
    ): Promise<string> {
        const client = this.clients.get(phoneNumber);
        if (!client) throw new Error('Client not initialized');

        await client.start({
            phoneNumber: () => Promise.resolve(phoneNumber),
            phoneCode: () => Promise.resolve(code),
            password: () => Promise.resolve(''),
            onError: (err) => { }
        });

        const session = client.session.save();
        if (session == void 0) throw new Error('Failed to save session');
        // delete the client from map
        this.clients.delete(phoneNumber);
        // emit an event to  save and listen for new messages
        this.eventEmitter.emit('telegram.session.created', {
            phoneNumber,
            session,
            userId,
            client
        });

        console.log('You should now be connected.');
        console.log('Session:', session);

        return session;
    }

    /**
     * Helper: Build a client from session string
     */
    async getClient(session: string): Promise<TelegramClient> {

        // 🔑 ensure credentials exist
        if (!this.apiId || !this.apiHash) {
            await this.setCredentialsFromAdmin();
        }
        const client = new TelegramClient(
            new StringSession(session),
            this.apiId,
            this.apiHash,
            { connectionRetries: 5 }
        );

        await client.connect();

        const isAuthorized = await client.checkAuthorization();
        if (!isAuthorized) {
            throw new Error('Session is not authorized. Please log in again.');
        }

        return client;
    }

    private async setCredentialsFromAdmin(): Promise<any> {
        try {
            const credential =
                await this.adminCredentialsService.getTelegramCredentialsFromAdmin(
                    'telegram'
                );
            console.log('Raw credential response:', credential);

            if (!credential.apiId || !credential.apiHash) {
                throw new Error(
                    'Telegram credentials not found from admin service'
                );
            }

            this.apiId = credential.apiId;
            this.apiHash = credential.apiHash;

            /*
   this.apiId = Number(process.env.TELEGRAM_APP_ID!)
   this.apiHash = process.env.TELEGRAM_APP_HASH!;
                  */

            console.log('Telegram credentials set from admin service');
        } catch (err) {
            console.error('Error in setCredentialsFromAdmin:', err);
            throw err;
        }
    }
}