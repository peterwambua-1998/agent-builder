import {
    Table,
    Column,
    Model,
    DataType,
    ForeignKey,
    BelongsTo,
    HasMany,
    AllowNull
} from 'sequelize-typescript';
import { Subscriber } from '../../subscribers/models/subscriber.model';
import { SubscriptionPlan } from '../../subscription-plans/models/subscription-plan.model';
import { SubscriptionOverride } from './subscription-override.model';
import { SubscriptionInvoice } from '../../invoices/models/subscription-invoice.model';

@Table({
    tableName: 'subscriptions',
    timestamps: true
})
export class Subscription extends Model {
    @Column({
        type: DataType.INTEGER,
        primaryKey: true,
        autoIncrement: true
    })
    declare id: number;

    @AllowNull(false)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    userId: string;

    @ForeignKey(() => Subscriber)
    @Column({
        type: DataType.INTEGER,
        allowNull: false
    })
    subscriber_id: number;

    @ForeignKey(() => SubscriptionPlan)
    @Column({
        type: DataType.INTEGER,
        allowNull: false
    })
    plan_id: number;

    @Column({
        type: DataType.STRING(50),
        allowNull: false,
        defaultValue: 'trial'
    })
    status: string; // trial, active, past_due, canceled, expired

    @Column({
        type: DataType.STRING(20),
        allowNull: false,
        defaultValue: 'monthly'
    })
    billing_frequency: string; // monthly, annual

    @Column({
        type: DataType.DATE,
        allowNull: false,
        defaultValue: DataType.NOW
    })
    start_date: Date;

    @Column({
        type: DataType.DATE,
        allowNull: true
    })
    trial_end_date: Date;

    @Column({
        type: DataType.DATE,
        allowNull: true
    })
    next_billing_date: Date;

    @Column({
        type: DataType.DATE,
        allowNull: true
    })
    end_date: Date;

    @Column({
        type: DataType.BOOLEAN,
        defaultValue: true
    })
    auto_renew: boolean;

    @Column({
        type: DataType.DATE,
        allowNull: true
    })
    cancellation_date: Date;

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
    cancellation_reason: string;

    @Column({
        type: DataType.INTEGER,
        allowNull: true
    })
    payment_method_id: number;

    @BelongsTo(() => Subscriber)
    subscriber: Subscriber;

    @BelongsTo(() => SubscriptionPlan)
    plan: SubscriptionPlan;

    @HasMany(() => SubscriptionOverride)
    overrides: SubscriptionOverride[];

    @HasMany(() => SubscriptionInvoice)
    invoices: SubscriptionInvoice[];
}
