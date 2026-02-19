import {
    BelongsTo,
    Column,
    DataType,
    ForeignKey,
    Index,
    Model,
    Table
} from 'sequelize-typescript';
import { Order } from './order.model';

export enum ActivityType {
    ORDER_CREATED = 'ORDER_CREATED',
    ORDER_PAYMENT = 'ORDER_PAYMENT',
    ORDER_CANCEL = 'ORDER_CANCEL',
    PRINT_ORDER = 'PRINT_ORDER',
    MAIL_ORDER = 'MAIL_ORDER',
    EMAIL_INVOICE = 'EMAIL_INVOICE',
    INVOICE_DOWNLOADED = 'INVOICE_DOWNLOADED',
    INVOICE_CREATED = 'INVOICE_CREATED',
    ORDER_DOWNLOADED = 'ORDER_DOWNLOADED',
    RETURN_CREATED = 'RETURN_CREATED',
    RETURN_APPROVED = 'RETURN_APPROVED',
    RETURN_DECLINED = 'RETURN_DECLINED'
}

@Table({
    tableName: 'order_timelines',
    timestamps: true
})
export class OrderTimeline extends Model {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true
    })
    declare id: string;

    @ForeignKey(() => Order)
    @Index
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare orderId: string;

    @BelongsTo(() => Order)
    declare order: Order;

    @Column({
        type: DataType.ENUM(...Object.values(ActivityType)),
        allowNull: false
    })
    @Index
    declare type: ActivityType;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare title: string;

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
    declare description: string;

    @Column({
        type: DataType.UUID,
        allowNull: true
    })
    @Index
    declare performedBy: string;

    @Column({
        type: DataType.DATE,
        defaultValue: DataType.NOW
    })
    declare activityDate: Date;
}
