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
import { Order } from '../../order/models/order.model';
import { Client } from '../../clients/clients.model';
import { ReturnItem } from './return-item.model';

@Table({
    tableName: 'returns',
    timestamps: true
})
export class Return extends Model {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column(DataType.UUID)
    declare id: string;

    @ForeignKey(() => Order)
    @Column(DataType.UUID)
    declare orderId: string;

    @ForeignKey(() => Client)
    @Column(DataType.UUID)
    declare clientId: string;

    @Column({
        type: DataType.STRING,
        allowNull: false,
        unique: true
    })
    declare returnNumber: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare reason: string;

    @Column({
        type: DataType.STRING,
        defaultValue: 'Pending'
    })
    declare status: string;

    @Column(DataType.TEXT)
    declare notes: string;

    @BelongsTo(() => Order)
    declare order: Order;

    @BelongsTo(() => Client)
    declare client: Client;

    @HasMany(() => ReturnItem, { as: 'returnItems' })
    declare returnItems: ReturnItem[];
}
