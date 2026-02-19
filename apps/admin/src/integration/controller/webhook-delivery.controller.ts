import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { WebhookDeliveryService } from '../services/webhook-delivery.service';
import { WebhookDelivery } from '../database-models/webhook_delivery.model';

@Controller()
export class WebhookDeliveryController {
    constructor(
        private readonly webhookDeliveryService: WebhookDeliveryService
    ) {}

    @MessagePattern('webhook-delivery.create')
    async create(@Payload() data: Partial<WebhookDelivery>) {
        return this.webhookDeliveryService.create(data);
    }

    @MessagePattern('webhook-delivery.findAll')
    async findAll() {
        return this.webhookDeliveryService.findAll();
    }

    @MessagePattern('webhook-delivery.findOne')
    async findOne(@Payload() id: string) {
        return this.webhookDeliveryService.findOne(id);
    }

    @MessagePattern('webhook-delivery.update')
    async update(
        @Payload() payload: { id: string; data: Partial<WebhookDelivery> }
    ) {
        const { id, data } = payload;
        return this.webhookDeliveryService.update(id, data);
    }

    @MessagePattern('webhook-delivery.delete')
    async delete(@Payload() id: string) {
        await this.webhookDeliveryService.delete(id);
        return { deleted: true };
    }

    @MessagePattern('webhook-delivery.findByWebhookId')
    async findByWebhookId(@Payload() webhookId: string) {
        return this.webhookDeliveryService.findBywebhookId(webhookId);
    }

    // WEB HOOK REGISTRATION
}
