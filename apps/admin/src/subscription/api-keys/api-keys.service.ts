import { Injectable } from '@nestjs/common';
import { SubscriberApiKey } from './models/subscriber-api-key.model';
import { Subscriber } from '../subscribers/models/subscriber.model';
import type { CreateApiKeyDto } from './dto/create-api-key.dto';
import type { UpdateApiKeyDto } from './dto/update-api-key.dto';
import { randomBytes } from 'crypto';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class ApiKeysService {
    constructor(
        @InjectModel(SubscriberApiKey)
        private apiKeyModel: typeof SubscriberApiKey
    ) {}

    async create(
        createApiKeyDto: CreateApiKeyDto,
        userId: string
    ): Promise<SubscriberApiKey> {
        // Generate a secure API key
        const apiKey = this.generateApiKey();
        return this.apiKeyModel.create({
            ...createApiKeyDto,
            api_key: apiKey,
            userId
        });
    }

    async findBySubscriber(
        subscriberId: number,
        userId: string | undefined
    ): Promise<SubscriberApiKey[]> {
        return this.apiKeyModel.findAll({
            where: { subscriber_id: subscriberId },
            include: [{ model: Subscriber, as: 'subscriber' }],
            order: [['createdAt', 'DESC']]
        });
    }

    async findActiveBySubscriber(
        subscriberId: number,
        userId: string | undefined
    ): Promise<SubscriberApiKey[]> {
        return this.apiKeyModel.findAll({
            where: {
                subscriber_id: subscriberId,
                is_active: true
            },
            include: [{ model: Subscriber, as: 'subscriber' }],
            order: [['createdAt', 'DESC']]
        });
    }

    async findOne(
        id: number,
        userId: string | undefined
    ): Promise<SubscriberApiKey | null> {
        return this.apiKeyModel.findByPk(id, {
            include: [{ model: Subscriber, as: 'subscriber' }]
        });
    }

    async findByApiKey(apiKey: string): Promise<SubscriberApiKey | null> {
        return this.apiKeyModel.findOne({
            where: { api_key: apiKey },
            include: [{ model: Subscriber, as: 'subscriber' }]
        });
    }

    async update(
        id: number,
        updateApiKeyDto: UpdateApiKeyDto,
        userId: string
    ): Promise<SubscriberApiKey | null> {
        const [affectedCount] = await this.apiKeyModel.update(updateApiKeyDto, {
            where: { id }
        });
        if (affectedCount === 0) {
            return null;
        }
        return this.findOne(id, userId);
    }

    async updateLastUsed(
        id: number,
        userId: string
    ): Promise<SubscriberApiKey | null> {
        const [affectedCount] = await this.apiKeyModel.update(
            { last_used_at: new Date() },
            { where: { id } }
        );
        if (affectedCount === 0) {
            return null;
        }
        return this.findOne(id, userId);
    }

    async deactivate(
        id: number,
        userId: string
    ): Promise<SubscriberApiKey | null> {
        const [affectedCount] = await this.apiKeyModel.update(
            { is_active: false },
            { where: { id } }
        );
        if (affectedCount === 0) {
            return null;
        }
        return this.findOne(id, userId);
    }

    async remove(id: number, userId: string): Promise<boolean> {
        const affectedCount = await this.apiKeyModel.destroy({
            where: { id }
        });
        return affectedCount > 0;
    }

    async validateApiKey(
        apiKey: string,
        userId: string | undefined
    ): Promise<SubscriberApiKey | null> {
        const key = await this.findByApiKey(apiKey);
        if (!key || !key.is_active) {
            return null;
        }
        // Check if key is expired
        if (key.expires_at && new Date() > key.expires_at) {
            // userId is not directly used in deactivate, but it's good practice to pass it if the method were to log it
            await this.deactivate(key.id, userId || 'system');
            return null;
        }
        // Update last used timestamp
        await this.updateLastUsed(key.id, userId || 'system');
        return key;
    }

    private generateApiKey(): string {
        const prefix = 'sk_';
        const randomPart = randomBytes(32).toString('hex');
        return `${prefix}${randomPart}`;
    }
}
