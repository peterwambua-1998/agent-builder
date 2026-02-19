import {
    Table,
    Column,
    Model,
    DataType,
    PrimaryKey,
    Default,
    AllowNull,
    ForeignKey,
    BelongsTo,
    HasMany,
    CreatedAt,
    UpdatedAt
} from 'sequelize-typescript';
import { Customer } from './customer.model';
import { OrderItem } from './order-item.model';

@Table({
    tableName: 'orders',
    timestamps: true
})
export class Order extends Model {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column(DataType.UUID)
    declare id: string;

    @AllowNull(false)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare projectId: string;

    @AllowNull(false)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare userId: string;

    @AllowNull(false)
    @Column(DataType.STRING)
    declare orderNumber: string;

    @ForeignKey(() => Customer)
    @Column(DataType.UUID)
    declare customerId: string;

    @AllowNull(false)
    @Column(DataType.STRING)
    declare status: string;

    @Column(DataType.STRING)
    declare platform: string;

    @Column(DataType.STRING)
    declare platformOrderId: string;

    @Column(DataType.DECIMAL(10, 2))
    declare subtotal: number;

    @Column(DataType.DECIMAL(10, 2))
    declare tax: number;

    @Column(DataType.DECIMAL(10, 2))
    declare shipping: number;

    @Column(DataType.DECIMAL(10, 2))
    declare total: number;

    @Column(DataType.JSONB)
    declare shippingAddress: any;

    @Column(DataType.JSONB)
    declare billingAddress: any;

    @Column(DataType.DATE)
    declare orderDate: Date;

    @BelongsTo(() => Customer)
    declare customer: Customer;

    @HasMany(() => OrderItem)
    declare items: OrderItem[];

    @CreatedAt
    declare createdAt: Date;

    @UpdatedAt
    declare updatedAt: Date;
}
