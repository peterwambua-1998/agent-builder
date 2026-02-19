import {
    Table,
    Column,
    Model,
    DataType,
    ForeignKey,
    BelongsTo,
    AllowNull
} from 'sequelize-typescript';
import { Subscriber } from '../../subscribers/models/subscriber.model';
import { SubscriptionInvoice } from '../../invoices/models/subscription-invoice.model';
import { SubscriptionPaymentMethod } from './subscription-payment-method.model';

@Table({
    tableName: 'payment_transactions',
    timestamps: true
})
export class PaymentTransaction extends Model {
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

    @ForeignKey(() => SubscriptionInvoice)
    @Column({
        type: DataType.INTEGER,
        allowNull: true
    })
    invoice_id: number;

    @ForeignKey(() => SubscriptionPaymentMethod)
    @Column({
        type: DataType.INTEGER,
        allowNull: true
    })
    payment_method_id: number;

    @Column({
        type: DataType.DECIMAL(10, 2),
        allowNull: false
    })
    amount: number;

    @Column({
        type: DataType.STRING(3),
        defaultValue: 'USD'
    })
    currency: string;

    @Column({
        type: DataType.STRING(50),
        allowNull: false
    })
    status: string;

    @Column({
        type: DataType.STRING(255),
        allowNull: true
    })
    provider_transaction_id: string;

    @Column({
        type: DataType.DATE,
        allowNull: false,
        defaultValue: DataType.NOW
    })
    transaction_date: Date;

    @Column({
        type: DataType.JSON,
        allowNull: true
    })
    provider_response: object;

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
    notes: string;

    @BelongsTo(() => Subscriber)
    subscriber: Subscriber;

    @BelongsTo(() => SubscriptionInvoice)
    invoice: SubscriptionInvoice;

    @BelongsTo(() => SubscriptionPaymentMethod)
    payment_method: SubscriptionPaymentMethod;
}
