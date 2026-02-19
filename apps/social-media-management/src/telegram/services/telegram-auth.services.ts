import { Inject, Injectable } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class TelegramAuthService {
    constructor(
        @Inject('INTEGRATIONS_SERVICE')
        private readonly integrationsService: ClientProxy
    ) {}

    async getTelegramClientByUserId(phone: string, userId: string) {
        try {
            const result = await firstValueFrom(
                this.integrationsService.send('telegram.getClient', {
                    phone,
                    userId
                })
            );
            console.log(
                'Fetched Telegram client:',
                result,
                'typeof result:',
                typeof result
            );
            return result;
        } catch (error) {
            throw new Error(`Failed to get Telegram client: ${error.message}`);
        }
    }
}
