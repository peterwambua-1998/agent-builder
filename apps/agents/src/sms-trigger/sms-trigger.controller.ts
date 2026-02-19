import {
    Controller,
    Post,
    Get,
    Put,
    Delete,
    Param,
    Body,
    HttpException,
    HttpStatus,
    BadRequestException,
    Res
} from '@nestjs/common';
import { Response } from 'express';
import { SmsTriggerService } from './sms-trigger.service';
import { SmsTriggerConfigDto, IncomingSmsDto } from './sms-trigger.dto';
import { MessagePattern, Payload } from '@nestjs/microservices';

@Controller()
export class SmsTriggerController {
    constructor(private readonly smsTriggerService: SmsTriggerService) {}

    @MessagePattern('smsTrigger.createConfig')
    async createConfig(
        @Payload()
        data: {
            agentId: string;
            config: SmsTriggerConfigDto;
            userId: string;
        }
    ) {
        console.log('data', data);
        try {
            data.config.userId = data.userId;
            return await this.smsTriggerService.createOrUpdateConfig(
                data.agentId,
                data.config
            );
        } catch (error) {
            throw error;
        }
    }

    @MessagePattern('smsTrigger.getConfig')
    async getConfig(@Payload() data: { agentId: string }) {
        try {
            return await this.smsTriggerService.getConfig(data.agentId);
        } catch (error) {
            throw error;
        }
    }

    // Webhook endpoint for incoming SMS from Africa's Talking
    @Post('webhooks/sms/incoming')
    async handleIncomingSms(
        @Body() incomingSms: IncomingSmsDto,
        @Res() res: Response
    ) {
        try {
            console.log('Received SMS Webhook Payload:', incomingSms);

            await this.smsTriggerService.handleIncomingSms(incomingSms);

            // Africa's Talking expects a 200 OK.
            // Sending an empty body ensures no auto-reply is triggered by the webhook response itself.
            // We handle replies via the API in the service.
            res.status(HttpStatus.OK).send();
        } catch (error) {
            console.error('Error handling SMS webhook:', error);
            // Return 200 to prevent AT from retrying if it's a processing error
            res.status(HttpStatus.OK).send();
        }
    }
}
