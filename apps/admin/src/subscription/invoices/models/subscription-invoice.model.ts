import {
    Table,
    Column,
    Model,
    DataType,
    ForeignKey,
    BelongsTo,
    AllowNull
} from 'sequelize-typescript';
import { Subscription } from '../../subscriptions/models/subscription.model';

@Table({
    tableName: 'subscription_invoices',
    timestamps: true
})
export class SubscriptionInvoice extends Model {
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

    @ForeignKey(() => Subscription)
    @Column({
        type: DataType.INTEGER,
        allowNull: false
    })
    subscription_id: number;

    @Column({
        type: DataType.STRING(100),
        allowNull: false,
        unique: true
    })
    invoice_number: string;

    @Column({
        type: DataType.DECIMAL(10, 2),
        allowNull: false
    })
    amount: number;

    @Column({
        type: DataType.DECIMAL(10, 2),
        defaultValue: 0
    })
    tax_amount: number;

    @Column({
        type: DataType.DECIMAL(10, 2),
        allowNull: false
    })
    total_amount: number;

    @Column({
        type: DataType.STRING(3),
        defaultValue: 'USD'
    })
    currency: string;

    @Column({
        type: DataType.STRING(50),
        allowNull: false,
        defaultValue: 'draft'
    })
    status: string; // draft, sent, paid, overdue, void

    @Column({
        type: DataType.DATEONLY,
        allowNull: false
    })
    issue_date: Date;

    @Column({
        type: DataType.DATEONLY,
        allowNull: false
    })
    due_date: Date;

    @Column({
        type: DataType.DATEONLY,
        allowNull: true
    })
    paid_date: Date;

    @Column({
        type: DataType.JSON,
        allowNull: true
    })
    billing_address: object;

    @Column({
        type: DataType.INTEGER,
        allowNull: true
    })
    payment_method_id: number;

    @BelongsTo(() => Subscription)
    subscription: Subscription;
}
