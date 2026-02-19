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
    CreatedAt,
    UpdatedAt
} from 'sequelize-typescript';
import { Order } from './order.model';
import { Product } from './product.model';

@Table({
    tableName: 'order_items',
    timestamps: true
})
export class OrderItem extends Model {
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

    @ForeignKey(() => Order)
    @AllowNull(false)
    @Column(DataType.UUID)
    declare orderId: string;

    @ForeignKey(() => Product)
    @Column(DataType.UUID)
    declare productId: string;

    @Column(DataType.STRING)
    declare productName: string;

    @Column(DataType.STRING)
    declare sku: string;

    @Column(DataType.INTEGER)
    declare quantity: number;

    @Column(DataType.DECIMAL(10, 2))
    declare price: number;

    @Column(DataType.DECIMAL(10, 2))
    declare total: number;

    @BelongsTo(() => Order)
    declare order: Order;

    @BelongsTo(() => Product)
    declare product: Product;

    @CreatedAt
    declare createdAt: Date;

    @UpdatedAt
    declare updatedAt: Date;
}
