import {
    Table,
    Column,
    Model,
    DataType,
    ForeignKey,
    BelongsTo
} from 'sequelize-typescript';
import { PurchaseOrder } from './purchase-order.entity';

export interface POItemCreationAttributes {
    po_id: string;
    product_id: string;
    variant_id: string;
    quantity: number;
    received_quantity: number;
    unit_cost: number;
    subtotal: number;
    tax_amount: number;
    discount_amount: number;
    total_amount: number;
    expected_delivery_date: Date;
}

@Table({
    tableName: 'po_items',
    timestamps: true
})
export class POItem extends Model<POItem, POItemCreationAttributes> {
    @Column({
        type: DataType.UUID,
        primaryKey: true,
        defaultValue: DataType.UUIDV4
    })
    declare id: string;

    @ForeignKey(() => PurchaseOrder)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare po_id: string;

    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare product_id: string;

    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare variant_id: string;

    @Column({
        type: DataType.INTEGER,
        allowNull: false
    })
    declare quantity: number;

    @Column({
        type: DataType.INTEGER,
        defaultValue: 0
    })
    declare received_quantity: number;

    @Column({
        type: DataType.DECIMAL(15, 2),
        allowNull: false
    })
    declare unit_cost: number;

    @Column({
        type: DataType.DECIMAL(15, 2),
        allowNull: false
    })
    declare subtotal: number;

    @Column({
        type: DataType.DECIMAL(15, 2),
        defaultValue: 0.0
    })
    declare tax_amount: number;

    @Column({
        type: DataType.DECIMAL(15, 2),
        defaultValue: 0.0
    })
    declare discount_amount: number;

    @Column({
        type: DataType.DECIMAL(15, 2),
        allowNull: false
    })
    declare total_amount: number;

    @Column({
        type: DataType.DATEONLY
    })
    declare expected_delivery_date: Date;

    @BelongsTo(() => PurchaseOrder)
    declare purchase_order: PurchaseOrder;
}
