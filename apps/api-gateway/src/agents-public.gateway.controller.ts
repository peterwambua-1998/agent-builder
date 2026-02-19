import { Body, Controller, Inject, Post } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';

@Controller()
export class AgentsPublicGatewayController {
    constructor(@Inject('AGENTS_SERVICE') private agentsClient: ClientProxy) {}

    @Post('agents/sync-variables')
    async syncVariables(@Body() data: any) {
        return await firstValueFrom(
            this.agentsClient.send('agents.syncVariables', data)
        );
    }
}
