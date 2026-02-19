import {
    Table,
    Column,
    Model,
    DataType,
    ForeignKey,
    BelongsTo,
    AllowNull
} from 'sequelize-typescript';
import { Subscriber } from './subscriber.model';

@Table({
    tableName: 'subscriber_billing',
    timestamps: true
})
export class SubscriberBilling extends Model {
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
        allowNull: false,
        unique: true
    })
    subscriber_id: number;

    @Column({
        type: DataType.JSON,
        allowNull: true
    })
    billing_address: object;

    @Column({
        type: DataType.STRING(100),
        allowNull: true
    })
    vat_number: string;

    @Column({
        type: DataType.STRING(255),
        allowNull: true
    })
    billing_email: string;

    @Column({
        type: DataType.JSON,
        allowNull: true
    })
    payment_method_details: object;

    @Column({
        type: DataType.STRING(20),
        defaultValue: 'monthly'
    })
    billing_frequency: string;

    @Column({
        type: DataType.DATE,
        allowNull: true
    })
    next_billing_date: Date;

    @BelongsTo(() => Subscriber)
    subscriber: Subscriber;
}
