import { Injectable } from '@nestjs/common';
import { SubscriptionPaymentMethod } from './models/subscription-payment-method.model';
import { PaymentTransaction } from './models/payment-transaction.model';
import { Subscriber } from '../subscribers/models/subscriber.model';
import type { CreatePaymentMethodDto } from './dto/create-payment-method.dto';
import type { UpdatePaymentMethodDto } from './dto/update-payment-method.dto';
import type { CreatePaymentTransactionDto } from './dto/create-payment-transaction.dto';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class PaymentMethodsService {
    constructor(
        @InjectModel(SubscriptionPaymentMethod)
        private paymentMethodModel: typeof SubscriptionPaymentMethod,
        @InjectModel(PaymentTransaction)
        private paymentTransactionModel: typeof PaymentTransaction
    ) {}

    // Payment Methods CRUD
    async createPaymentMethod(
        createPaymentMethodDto: CreatePaymentMethodDto,
        userId: string
    ): Promise<SubscriptionPaymentMethod> {
        // If this is set as default, unset other default payment methods for this subscriber
        if (createPaymentMethodDto.is_default) {
            await this.paymentMethodModel.update(
                { is_default: false },
                {
                    where: {
                        subscriber_id: createPaymentMethodDto.subscriber_id
                    }
                }
            );
        }
        return this.paymentMethodModel.create({
            ...createPaymentMethodDto,
            created_by_user_id: userId
        } as any);
    }

    async findPaymentMethodsBySubscriber(
        subscriberId: number,
        userId: string | undefined
    ): Promise<SubscriptionPaymentMethod[]> {
        const whereClause: any = { subscriber_id: subscriberId };
        // if (userId) {
        //   whereClause.created_by_user_id = userId;
        // }
        return this.paymentMethodModel.findAll({
            where: whereClause,
            include: [{ model: Subscriber, as: 'subscriber' }],
            order: [
                ['is_default', 'DESC'],
                ['createdAt', 'DESC']
            ]
        });
    }

    async findValidPaymentMethodsBySubscriber(
        subscriberId: number,
        userId: string | undefined
    ): Promise<SubscriptionPaymentMethod[]> {
        const whereClause: any = {
            subscriber_id: subscriberId,
            is_valid: true
        };
        // if (userId) {
        //   whereClause.created_by_user_id = userId;
        // }
        return this.paymentMethodModel.findAll({
            where: whereClause,
            include: [{ model: Subscriber, as: 'subscriber' }],
            order: [
                ['is_default', 'DESC'],
                ['createdAt', 'DESC']
            ]
        });
    }

    async findDefaultPaymentMethod(
        subscriberId: number,
        userId: string | undefined
    ): Promise<SubscriptionPaymentMethod | null> {
        const whereClause: any = {
            subscriber_id: subscriberId,
            is_default: true,
            is_valid: true
        };
        // if (userId) {
        //   whereClause.created_by_user_id = userId;
        // }
        return this.paymentMethodModel.findOne({
            where: whereClause,
            include: [{ model: Subscriber, as: 'subscriber' }]
        });
    }

    async findOnePaymentMethod(
        id: number,
        userId: string | undefined
    ): Promise<SubscriptionPaymentMethod | null> {
        const whereClause: any = { id };
        // if (userId) {
        //   whereClause.created_by_user_id = userId;
        // }
        return this.paymentMethodModel.findByPk(id, {
            include: [{ model: Subscriber, as: 'subscriber' }]
        });
    }

    async updatePaymentMethod(
        id: number,
        updatePaymentMethodDto: UpdatePaymentMethodDto,
        userId: string
    ): Promise<SubscriptionPaymentMethod | null> {
        // If setting as default, unset other defaults for this subscriber
        if (updatePaymentMethodDto.is_default) {
            const paymentMethod = await this.findOnePaymentMethod(id, userId);
            if (paymentMethod) {
                await this.paymentMethodModel.update(
                    { is_default: false },
                    { where: { subscriber_id: paymentMethod.subscriber_id } }
                );
            }
        }
        const [affectedCount] = await this.paymentMethodModel.update(
            updatePaymentMethodDto,
            {
                where: { id }
            }
        );
        if (affectedCount === 0) {
            return null;
        }
        return this.findOnePaymentMethod(id, userId);
    }

    async removePaymentMethod(id: number, userId: string): Promise<boolean> {
        const affectedCount = await this.paymentMethodModel.destroy({
            where: { id }
        });
        return affectedCount > 0;
    }

    // Payment Transactions CRUD
    async createTransaction(
        createTransactionDto: CreatePaymentTransactionDto,
        userId: string
    ): Promise<PaymentTransaction> {
        return this.paymentTransactionModel.create({
            ...createTransactionDto,
            created_by_user_id: userId
        } as any);
    }

    async findTransactionsBySubscriber(
        subscriberId: number,
        userId: string | undefined
    ): Promise<PaymentTransaction[]> {
        const whereClause: any = { subscriber_id: subscriberId };
        // if (userId) {
        //   whereClause.created_by_user_id = userId;
        // }
        return this.paymentTransactionModel.findAll({
            where: whereClause,
            include: [
                { model: Subscriber, as: 'subscriber' },
                { model: SubscriptionPaymentMethod, as: 'payment_method' }
            ],
            order: [['transaction_date', 'DESC']]
        });
    }

    async findTransactionsByPaymentMethod(
        paymentMethodId: number,
        userId: string | undefined
    ): Promise<PaymentTransaction[]> {
        const whereClause: any = { payment_method_id: paymentMethodId };
        // if (userId) {
        //   whereClause.created_by_user_id = userId;
        // }
        return this.paymentTransactionModel.findAll({
            where: whereClause,
            include: [
                { model: Subscriber, as: 'subscriber' },
                { model: SubscriptionPaymentMethod, as: 'payment_method' }
            ],
            order: [['transaction_date', 'DESC']]
        });
    }

    async findTransactionsByStatus(
        status: string,
        userId: string | undefined
    ): Promise<PaymentTransaction[]> {
        const whereClause: any = { status };
        // if (userId) {
        //   whereClause.created_by_user_id = userId;
        // }
        return this.paymentTransactionModel.findAll({
            where: whereClause,
            include: [
                { model: Subscriber, as: 'subscriber' },
                { model: SubscriptionPaymentMethod, as: 'payment_method' }
            ],
            order: [['transaction_date', 'DESC']]
        });
    }

    async findOneTransaction(
        id: number,
        userId: string | undefined
    ): Promise<PaymentTransaction | null> {
        const whereClause: any = { id };
        // if (userId) {
        //   whereClause.created_by_user_id = userId;
        // }
        return this.paymentTransactionModel.findByPk(id, {
            include: [
                { model: Subscriber, as: 'subscriber' },
                { model: SubscriptionPaymentMethod, as: 'payment_method' }
            ]
        });
    }

    async updateTransactionStatus(
        id: number,
        status: string,
        providerResponse?: object,
        userId?: string // userId is optional here as it might be a system update
    ): Promise<PaymentTransaction | null> {
        const updateData: any = { status };
        if (providerResponse) {
            updateData.provider_response = providerResponse;
        }
        // Optionally add updated_by_user_id if you have such a field
        // if (userId) {
        //   updateData.updated_by_user_id = userId;
        // }
        const [affectedCount] = await this.paymentTransactionModel.update(
            updateData,
            {
                where: { id }
            }
        );
        if (affectedCount === 0) {
            return null;
        }
        return this.findOneTransaction(id, userId);
    }
}
