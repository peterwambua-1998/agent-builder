import {
    Injectable,
    NotFoundException,
    Logger,
    InternalServerErrorException
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { WebhookRegistration } from '../database-models/webhook_registration.model';
import { WEBHOOK_REGISTRATION_SEED } from '../seed/webhook.registration.seed';

@Injectable()
export class WebhookRegistrationService {
    private readonly logger = new Logger(WebhookRegistrationService.name);

    constructor(
        @InjectModel(WebhookRegistration)
        private readonly registrationModel: typeof WebhookRegistration
    ) {}

    /**
     * Centralized error handler for logging and throwing InternalServerErrorException
     */
    private handleError(context: string, error: any): never {
        this.logger.error(`${context}: ${error.message}`, error.stack);
        throw new InternalServerErrorException(`Failed to ${context}`);
    }

    async create(
        data: Partial<WebhookRegistration>
    ): Promise<WebhookRegistration> {
        try {
            const result = await this.registrationModel.create(
                data as WebhookRegistration
            );
            this.logger.log(`Created WebhookRegistration: ${result.id}`);
            return result;
        } catch (error) {
            this.handleError('create WebhookRegistration', error);
        }
    }

    async findAll(): Promise<WebhookRegistration[]> {
        try {
            const result = await this.registrationModel.findAll();
            this.logger.log(`Fetched ${result.length} WebhookRegistrations`);
            return result;
        } catch (error) {
            this.handleError('fetch all WebhookRegistrations', error);
        }
    }

    async findOne(id: string): Promise<WebhookRegistration> {
        try {
            const record = await this.registrationModel.findByPk(id);
            if (!record) {
                this.logger.warn(`WebhookRegistration with id ${id} not found`);
                throw new NotFoundException(
                    `WebhookRegistration with id ${id} not found`
                );
            }
            this.logger.log(`Fetched WebhookRegistration: ${id}`);
            return record;
        } catch (error) {
            this.handleError('fetch WebhookRegistration by id', error);
        }
    }

    async findByEventType(event_type: string): Promise<WebhookRegistration> {
        try {
            const result = await this.registrationModel.findOne({
                where: { eventType: event_type }
            });
            if (!result) {
                this.logger.warn(
                    `WebhookRegistration with eventType ${event_type} not found`
                );
                throw new NotFoundException(
                    `WebhookRegistration with eventType ${event_type} not found`
                );
            }
            this.logger.log(
                `Fetched WebhookRegistration by eventType: ${event_type}`
            );
            return result;
        } catch (error) {
            this.handleError('fetch WebhookRegistration by eventType', error);
        }
    }

    async update(
        id: string,
        data: Partial<WebhookRegistration>
    ): Promise<WebhookRegistration> {
        try {
            const record = await this.findOne(id);
            const updated = await record.update(data);
            this.logger.log(`Updated WebhookRegistration: ${id}`);
            return updated;
        } catch (error) {
            this.handleError('update WebhookRegistration', error);
        }
    }

    async delete(id: string): Promise<void> {
        try {
            const record = await this.findOne(id);
            await record.destroy();
            this.logger.log(`Deleted WebhookRegistration: ${id}`);
        } catch (error) {
            this.handleError('delete WebhookRegistration', error);
        }
    }

    async seedWebhookRegistrations(): Promise<void> {
        try {
            await WebhookRegistration.sync({ force: true });
            console.log('Seeding WebhookRegistrations...');
            for (const seed of WEBHOOK_REGISTRATION_SEED) {
                await this.registrationModel.upsert(seed as any); // Inserts or updates
            }
            this.logger.log(
                `Seeded ${WEBHOOK_REGISTRATION_SEED.length} WebhookRegistrations`
            );
        } catch (error) {
            this.handleError('seed WebhookRegistrations', error);
        }
    }
}
