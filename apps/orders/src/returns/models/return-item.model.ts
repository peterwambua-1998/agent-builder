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
import { Return } from './return.model';
import { OrderItem } from '../../order/models/order-item.model';

@Table({
    tableName: 'return_items',
    timestamps: true
})
export class ReturnItem extends Model {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column(DataType.UUID)
    declare id: string;

    @ForeignKey(() => Return)
    @Column(DataType.UUID)
    declare returnId: string;

    @ForeignKey(() => OrderItem)
    @Column(DataType.UUID)
    declare orderItemId: string;

    @Column({
        type: DataType.DECIMAL(10, 3),
        allowNull: false
    })
    declare quantity: number;

    @Column(DataType.STRING)
    declare reason: string;

    @Column({
        type: DataType.STRING,
        defaultValue: 'Pending'
    })
    declare status: string;

    @BelongsTo(() => Return)
    declare return: Return;

    @BelongsTo(() => OrderItem)
    declare orderItem: OrderItem;
}
