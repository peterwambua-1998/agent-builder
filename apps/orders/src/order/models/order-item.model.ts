import {
    Table,
    Column,
    Model,
    DataType,
    BelongsTo,
    PrimaryKey,
    Default,
    ForeignKey
} from 'sequelize-typescript';
import { Order } from './order.model';

@Table({
    tableName: 'order_items',
    timestamps: true
})
export class OrderItem extends Model {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column(DataType.UUID)
    declare id: string;

    @ForeignKey(() => Order)
    @Column(DataType.UUID)
    declare orderId: string;

    // Standalone references to catalog microservice entities
    @Column({
        type: DataType.UUID,
        allowNull: false,
        comment: 'Reference to product in catalog microservice'
    })
    declare productId: string;

    @Column({
        type: DataType.UUID,
        allowNull: false,
        comment: 'Reference to product variant in catalog microservice'
    })
    declare variantId: string;

    // Standalone reference to inventory microservice entity
    @Column({
        type: DataType.UUID,
        allowNull: true,
        comment: 'Reference to inventory stock in inventory microservice'
    })
    declare inventoryStockId: string;

    @Column({
        type: DataType.DECIMAL(10, 2),
        allowNull: false
    })
    declare quantity: number;

    @Column({
        type: DataType.DECIMAL(15, 2),
        allowNull: false
    })
    declare unitPrice: number;

    @Column({
        type: DataType.DECIMAL(15, 2),
        allowNull: false
    })
    declare subtotal: number;

    @Column({
        type: DataType.DECIMAL(15, 2),
        defaultValue: 0
    })
    declare taxAmount: number;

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
        type: DataType.UUID,
        allowNull: true,
        comment: 'Reference to product slot in catalog microservice'
    })
    declare productSlotId: string | null;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare startDate: string | null;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare endDate: string | null;

    @BelongsTo(() => Order)
    declare order: Order;
}
