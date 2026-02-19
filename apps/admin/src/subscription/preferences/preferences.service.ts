import { Injectable } from '@nestjs/common';
import { SubscriberPreference } from '../subscribers/models/subscriber-preference.model';
import { Subscriber } from '../subscribers/models/subscriber.model';
import type { CreatePreferenceDto } from './dto/create-preference.dto';
import type { UpdatePreferenceDto } from './dto/update-preference.dto';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class PreferencesService {
    constructor(
        @InjectModel(SubscriberPreference)
        private preferenceModel: typeof SubscriberPreference
    ) {}

    async create(
        createPreferenceDto: CreatePreferenceDto,
        userId: string
    ): Promise<SubscriberPreference> {
        return this.preferenceModel.create({
            ...createPreferenceDto,
            created_by_user_id: userId
        } as any);
    }

    async findBySubscriber(
        subscriberId: number,
        userId: string | undefined
    ): Promise<SubscriberPreference[]> {
        const whereClause: any = { subscriber_id: subscriberId };
        // if (userId) {
        //   whereClause.created_by_user_id = userId;
        // }
        return this.preferenceModel.findAll({
            where: whereClause,
            include: [{ model: Subscriber, as: 'subscriber' }],
            order: [['preference_key', 'ASC']]
        });
    }

    async findByKey(
        subscriberId: number,
        preferenceKey: string,
        userId: string | undefined
    ): Promise<SubscriberPreference | null> {
        const whereClause: any = {
            subscriber_id: subscriberId,
            preference_key: preferenceKey
        };
        // if (userId) {
        //   whereClause.created_by_user_id = userId;
        // }
        return this.preferenceModel.findOne({
            where: whereClause,
            include: [{ model: Subscriber, as: 'subscriber' }]
        });
    }

    async update(
        subscriberId: number,
        preferenceKey: string,
        updatePreferenceDto: UpdatePreferenceDto,
        userId: string
    ): Promise<SubscriberPreference | null> {
        const [affectedCount] = await this.preferenceModel.update(
            updatePreferenceDto,
            {
                where: {
                    subscriber_id: subscriberId,
                    preference_key: preferenceKey
                }
            }
        );
        if (affectedCount === 0) {
            return null;
        }
        return this.findByKey(subscriberId, preferenceKey, userId);
    }

    async upsert(
        subscriberId: number,
        preferenceKey: string,
        preferenceValue: string,
        source = 'explicit',
        userId: string
    ): Promise<SubscriberPreference> {
        const [preference, created] = await this.preferenceModel.findOrCreate({
            where: {
                subscriber_id: subscriberId,
                preference_key: preferenceKey
            },
            defaults: {
                subscriber_id: subscriberId,
                preference_key: preferenceKey,
                preference_value: preferenceValue,
                source,
                confidence: 1.0,
                created_by_user_id: userId // Add userId to defaults for new records
            }
        });
        if (!created) {
            await preference.update({
                preference_value: preferenceValue,
                source,
                confidence: 1.0,
                updated_by_user_id: userId // Add userId for updates
            });
        }
        return preference;
    }

    async remove(
        subscriberId: number,
        preferenceKey: string,
        userId: string
    ): Promise<boolean> {
        const affectedCount = await this.preferenceModel.destroy({
            where: {
                subscriber_id: subscriberId,
                preference_key: preferenceKey
            }
        });
        return affectedCount > 0;
    }
}
