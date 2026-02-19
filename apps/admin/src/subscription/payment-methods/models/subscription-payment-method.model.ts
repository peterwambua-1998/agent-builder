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
import { PaymentTransaction } from './payment-transaction.model';

@Table({
    tableName: 'subscription_payment_methods',
    timestamps: true
})
export class SubscriptionPaymentMethod extends Model {
    @Column({
        type: DataType.INTEGER,
        primaryKey: true,
        autoIncrement: true
    })
    declare id: number;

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

    @Column({
        type: DataType.STRING(50),
        allowNull: false
    })
    provider: string; // stripe, paypal, etc.

    @Column({
        type: DataType.STRING(50),
        allowNull: false
    })
    payment_type: string; // credit_card, bank_account, etc.

    @Column({
        type: DataType.BOOLEAN,
        defaultValue: false
    })
    is_default: boolean;

    @Column({
        type: DataType.JSON,
        allowNull: false
    })
    details: object; // Provider-specific details (masked)

    @Column({
        type: DataType.BOOLEAN,
        defaultValue: true
    })
    is_valid: boolean;

    @Column({
        type: DataType.DATE,
        allowNull: true
    })
    expires_at: Date;

    @BelongsTo(() => Subscriber)
    subscriber: Subscriber;

    @HasMany(() => PaymentTransaction)
    transactions: PaymentTransaction[];
}
