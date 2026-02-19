import { Injectable } from '@nestjs/common';
import { Subscriber } from './models/subscriber.model';
import type { CreateSubscriberDto } from './dto/create-subscriber.dto';
import type { UpdateSubscriberDto } from './dto/update-subscriber.dto';
import { SubscriberBilling } from './models/subscriber-billing.model';
import { SubscriberNotificationPreference } from './models/subscriber-notification-preference.model';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class SubscribersService {
    constructor(
        @InjectModel(Subscriber)
        private readonly subscriberModel: typeof Subscriber
    ) {}

    async create(
        createSubscriberDto: CreateSubscriberDto,
        userId: string
    ): Promise<Subscriber> {
        return this.subscriberModel.create({
            ...createSubscriberDto,
            userId // Correct field name
        });
    }

    async findAll(
        page = 1,
        limit = 10,
        userId: string | undefined
    ): Promise<{ data: Subscriber[]; total: number }> {
        const offset = (page - 1) * limit;
        const whereClause: any = {};
        // if (userId) {
        //   whereClause.created_by_user_id = userId;
        // }
        const { count, rows } = await this.subscriberModel.findAndCountAll({
            where: whereClause,
            offset,
            limit,
            include: [
                { model: SubscriberBilling, as: 'billing' },
                {
                    model: SubscriberNotificationPreference,
                    as: 'notification_preferences'
                }
            ],
            order: [['createdAt', 'DESC']]
        });
        return { data: rows, total: count };
    }

    async findOne(
        id: number,
        userId: string | undefined
    ): Promise<Subscriber | null> {
        const whereClause: any = { id };
        // if (userId) {
        //   whereClause.created_by_user_id = userId;
        // }
        return this.subscriberModel.findByPk(id, {
            include: [
                { model: SubscriberBilling, as: 'billing' },
                {
                    model: SubscriberNotificationPreference,
                    as: 'notification_preferences'
                }
            ]
        });
    }

    async findByEmail(
        email: string,
        userId: string | undefined
    ): Promise<Subscriber | null> {
        const whereClause: any = { email };
        // if (userId) {
        //   whereClause.created_by_user_id = userId;
        // }
        return this.subscriberModel.findOne({
            where: whereClause,
            include: [
                { model: SubscriberBilling, as: 'billing' },
                {
                    model: SubscriberNotificationPreference,
                    as: 'notification_preferences'
                }
            ]
        });
    }

    async update(
        id: number,
        updateSubscriberDto: UpdateSubscriberDto,
        userId: string
    ): Promise<Subscriber | null> {
        const [affectedCount] = await this.subscriberModel.update(
            updateSubscriberDto,
            {
                where: { id }
            }
        );
        if (affectedCount === 0) {
            return null;
        }
        return this.findOne(id, userId);
    }

    async remove(id: number, userId: string): Promise<boolean> {
        const affectedCount = await this.subscriberModel.destroy({
            where: { id }
        });
        return affectedCount > 0;
    }

    async updateLastLogin(
        id: number,
        userId: string
    ): Promise<Subscriber | null> {
        const [affectedCount] = await this.subscriberModel.update(
            { last_login_at: new Date() },
            { where: { id } }
        );
        if (affectedCount === 0) {
            return null;
        }
        return this.findOne(id, userId);
    }
}
