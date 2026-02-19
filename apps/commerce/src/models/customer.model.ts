import {
    Table,
    Column,
    Model,
    DataType,
    PrimaryKey,
    Default,
    AllowNull,
    HasMany,
    CreatedAt,
    UpdatedAt
} from 'sequelize-typescript';
import { Order } from './order.model';

@Table({
    tableName: 'customers',
    timestamps: true
})
export class Customer extends Model {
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

    @Column(DataType.STRING)
    declare email: string;

    @Column(DataType.STRING)
    declare firstName: string;

    @Column(DataType.STRING)
    declare lastName: string;

    @Column(DataType.STRING)
    declare phone: string;

    @Column(DataType.JSONB)
    declare platformIds: any;

    @Column(DataType.DECIMAL(10, 2))
    declare totalSpent: number;

    @Column(DataType.INTEGER)
    declare orderCount: number;

    @Column(DataType.DATE)
    declare lastOrderDate: Date;

    @HasMany(() => Order)
    declare orders: Order[];

    @CreatedAt
    declare createdAt: Date;

    @UpdatedAt
    declare updatedAt: Date;
}
