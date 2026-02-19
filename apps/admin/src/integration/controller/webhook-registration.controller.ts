import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { WebhookRegistrationService } from '../services/webhook-registration.service';
import { WebhookRegistration } from '../database-models/webhook_registration.model';

@Controller()
export class WebhookRegistrationController {
    constructor(
        private readonly registrationService: WebhookRegistrationService
    ) {}

    @MessagePattern('webhook-registration.create')
    async create(@Payload() data: Partial<WebhookRegistration>) {
        return this.registrationService.create(data);
    }

    @MessagePattern('webhook-registration.findAll')
    async findAll() {
        return this.registrationService.findAll();
    }

    @MessagePattern('webhook-registration.findOne')
    async findOne(@Payload() id: string) {
        return this.registrationService.findOne(id);
    }

    @MessagePattern('webhook-registration.update')
    async update(
        @Payload()
        payload: {
            id: string;
            data: Partial<WebhookRegistration>;
        }
    ) {
        const { id, data } = payload;
        return this.registrationService.update(id, data);
    }

    @MessagePattern('webhook-registration.delete')
    async delete(@Payload() id: string) {
        await this.registrationService.delete(id);
        return { deleted: true };
    }

    @MessagePattern('webhook-registration.findByEventType')
    async findByEventType(@Payload() eventType: string) {
        return this.registrationService.findByEventType(eventType);
    }
}
