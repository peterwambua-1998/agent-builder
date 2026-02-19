import { Injectable } from '@nestjs/common';
import { SubscriberBilling } from '../subscribers/models/subscriber-billing.model';
import { Subscriber } from '../subscribers/models/subscriber.model';
import type { CreateBillingDto } from './dto/create-billing.dto';
import type { UpdateBillingDto } from './dto/update-billing.dto';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class BillingService {
    constructor(
        @InjectModel(SubscriberBilling)
        private readonly billingModel: typeof SubscriberBilling
    ) {}

    async create(
        createBillingDto: CreateBillingDto,
        userId: string
    ): Promise<SubscriberBilling> {
        return this.billingModel.create({
            ...createBillingDto,
            created_by_user_id: userId
        } as any);
    }

    async findBySubscriber(
        subscriberId: number,
        userId: string | undefined
    ): Promise<SubscriberBilling | null> {
        const whereClause: any = { subscriber_id: subscriberId };
        // Optionally add userId to the where clause if billing is user-specific
        // if (userId) {
        //   whereClause.created_by_user_id = userId;
        // }
        return this.billingModel.findOne({
            where: whereClause,
            include: [{ model: Subscriber, as: 'subscriber' }]
        });
    }

    async update(
        subscriberId: number,
        updateBillingDto: UpdateBillingDto,
        userId: string
    ): Promise<SubscriberBilling | null> {
        const whereClause: any = { subscriber_id: subscriberId };
        // Optionally add userId to the where clause if billing is user-specific
        // if (userId) {
        //   whereClause.created_by_user_id = userId;
        // }
        const [affectedCount] = await this.billingModel.update(
            updateBillingDto,
            {
                where: whereClause
            }
        );
        if (affectedCount === 0) {
            return null;
        }
        return this.findBySubscriber(subscriberId, userId);
    }

    async remove(subscriberId: number, userId: string): Promise<boolean> {
        const whereClause: any = { subscriber_id: subscriberId };
        // Optionally add userId to the where clause if billing is user-specific
        // if (userId) {
        //   whereClause.created_by_user_id = userId;
        // }
        const affectedCount = await this.billingModel.destroy({
            where: whereClause
        });
        return affectedCount > 0;
    }
}
