import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { WebhookDelivery } from '../database-models/webhook_delivery.model';

@Injectable()
export class WebhookDeliveryService {
    constructor(
        @InjectModel(WebhookDelivery)
        private readonly webhookDeliveryModel: typeof WebhookDelivery
    ) {}

    async create(data: Partial<WebhookDelivery>): Promise<WebhookDelivery> {
        return this.webhookDeliveryModel.create(data as WebhookDelivery);
    }

    async findAll(): Promise<WebhookDelivery[]> {
        return this.webhookDeliveryModel.findAll({ include: { all: true } });
    }

    async findOne(id: string): Promise<WebhookDelivery> {
        const delivery = await this.webhookDeliveryModel.findByPk(id, {
            include: { all: true }
        });
        if (!delivery) {
            throw new NotFoundException(
                `WebhookDelivery with id ${id} not found`
            );
        }
        return delivery;
    }

    async findBywebhookId(webhookId: string): Promise<WebhookDelivery[]> {
        return this.webhookDeliveryModel.findAll({
            where: { webhookId }
        });
    }

    async update(
        id: string,
        data: Partial<WebhookDelivery>
    ): Promise<WebhookDelivery> {
        const delivery = await this.findOne(id);
        return delivery.update(data);
    }

    async delete(id: string): Promise<void> {
        const delivery = await this.findOne(id);
        await delivery.destroy();
    }
}
