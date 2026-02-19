import {
    Table,
    Column,
    Model,
    DataType,
    BelongsTo,
    HasMany,
    PrimaryKey,
    Default,
    ForeignKey
} from 'sequelize-typescript';
import { OrderItem } from './order-item.model';
import { Invoice } from '../../invoices/models/invoice.model';
import { Client } from '../../clients/clients.model';
import { Contact } from '../../contacts/contacts.model';
import { OrderTimeline } from './order-timeline.model';

@Table({
    tableName: 'orders',
    timestamps: true
})
export class Order extends Model {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column(DataType.UUID)
    declare id: string;

    // ✅ Keep as standalone UUID field
    @Column({
        type: DataType.UUID,
        allowNull: false,
        comment: 'Reference to project in catalog microservice'
    })
    declare projectId: string;

    @Column({
        type: DataType.STRING,
        allowNull: false,
        unique: true
    })
    declare orderNumber: string;

    @ForeignKey(() => Client)
    @Column(DataType.UUID)
    declare clientId: string;

    @Column({
        type: DataType.DATE,
        defaultValue: DataType.NOW
    })
    declare orderDate: Date;

    @Column({
        type: DataType.STRING,
        defaultValue: 'Pending'
    })
    declare status: string;

    @Column({
        type: DataType.STRING,
        defaultValue: 'Unpaid'
    })
    declare paymentStatus: string;

    @Column({
        type: DataType.STRING,
        allowNull: false,
        defaultValue: 'Manual'
    })
    declare source: string;

    @Column({
        type: DataType.BOOLEAN,
        defaultValue: false
    })
    declare isReservedQtyReleased: boolean;

    @Column({
        type: DataType.STRING,
        defaultValue: 'delivery',
        comment: 'Delivery method: "delivery" or "self-pickup"'
    })
    declare deliveryMethod: string;

    @Column({
        type: DataType.DECIMAL(15, 2),
        defaultValue: 0
    })
    declare subtotal: number;

    @Column({
        type: DataType.DECIMAL(15, 2),
        defaultValue: 0
    })
    declare vatAmount: number;

    @Column({
        type: DataType.DECIMAL(15, 2),
        defaultValue: 0
    })
    declare shippingAmount: number;

    @Column({
        type: DataType.DECIMAL(15, 2),
        defaultValue: 0
    })
    declare discountAmount: number;

    @Column({
        type: DataType.DECIMAL(15, 2),
        allowNull: false
    })
    declare totalAmount: number;

    @Column({
        type: DataType.INTEGER,
        defaultValue: 1
    })
    declare currencyId: number;

    @Column({
        type: DataType.JSONB
    })
    declare shippingDetails: JSON;

    @Column({
        type: DataType.STRING
    })
    declare trackingNumber: string;

    @Column({
        type: DataType.STRING
    })
    declare trackingUrl: string;

    @Column(DataType.TEXT)
    declare notes: string;

    @BelongsTo(() => Client)
    declare client: Client;

    @HasMany(() => OrderItem)
    declare orderItems: OrderItem[];

    @HasMany(() => Invoice)
    declare invoices: Invoice[];

    @HasMany(() => OrderTimeline)
    declare timelines: OrderTimeline[];
}
