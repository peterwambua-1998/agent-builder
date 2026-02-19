import { Injectable } from '@nestjs/common';
import { SubscriberNotificationPreference } from './models/subscriber-notification-preference.model';
import { Subscriber } from './models/subscriber.model';
import type { CreateNotificationPreferenceDto } from './dto/create-notification-preference.dto';
import type { UpdateNotificationPreferenceDto } from './dto/update-notification-preference.dto';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class NotificationPreferencesService {
    constructor(
        @InjectModel(SubscriberNotificationPreference)
        private notificationPreferenceModel: typeof SubscriberNotificationPreference
    ) {}

    async create(
        createPreferenceDto: CreateNotificationPreferenceDto,
        userId: string
    ): Promise<SubscriberNotificationPreference> {
        return this.notificationPreferenceModel.create({
            ...createPreferenceDto,
            created_by_user_id: userId
        } as any);
    }

    async findBySubscriber(
        subscriberId: number,
        userId: string | undefined
    ): Promise<SubscriberNotificationPreference | null> {
        const whereClause: any = { subscriber_id: subscriberId };
        // if (userId) {
        //   whereClause.created_by_user_id = userId;
        // }
        return this.notificationPreferenceModel.findOne({
            where: whereClause,
            include: [{ model: Subscriber, as: 'subscriber' }]
        });
    }

    async update(
        subscriberId: number,
        updatePreferenceDto: UpdateNotificationPreferenceDto,
        userId: string
    ): Promise<SubscriberNotificationPreference | null> {
        const [affectedCount] = await this.notificationPreferenceModel.update(
            updatePreferenceDto,
            {
                where: { subscriber_id: subscriberId }
            }
        );
        if (affectedCount === 0) {
            return null;
        }
        return this.findBySubscriber(subscriberId, userId);
    }

    async upsert(
        subscriberId: number,
        preferenceData: Partial<CreateNotificationPreferenceDto>,
        userId: string
    ): Promise<SubscriberNotificationPreference> {
        const [preference, created] =
            await this.notificationPreferenceModel.findOrCreate({
                where: { subscriber_id: subscriberId },
                defaults: {
                    subscriber_id: subscriberId,
                    email_notifications: true,
                    app_notifications: true,
                    ...preferenceData,
                    created_by_user_id: userId // Add userId to defaults for new records
                }
            });
        if (!created) {
            await preference.update({
                ...preferenceData,
                updated_by_user_id: userId
            }); // Add userId for updates
        }
        return preference;
    }

    async remove(subscriberId: number, userId: string): Promise<boolean> {
        const affectedCount = await this.notificationPreferenceModel.destroy({
            where: { subscriber_id: subscriberId }
        });
        return affectedCount > 0;
    }
}
