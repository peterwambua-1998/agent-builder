import {
    Table,
    Column,
    Model,
    DataType,
    AllowNull
} from 'sequelize-typescript';

@Table({
    tableName: 'sales_discount',
    timestamps: true
})
export class SalesDiscount extends Model {
    @AllowNull(false)
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true
    })
    declare id: string;

    @AllowNull(false)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare userId: string;

    @AllowNull(false)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare projectId: string;

    @AllowNull(false)
    @Column({
        type: DataType.ENUM('amount', 'percentage'),
        allowNull: false
    })
    declare calculationType: 'amount' | 'percentage';

    @AllowNull(false)
    @Column({
        type: DataType.DECIMAL(10, 2),
        allowNull: false
    })
    declare value: number;

    @Column({
        type: DataType.TEXT
    })
    declare description: string;

    @Column({
        type: DataType.DATE
    })
    declare createdAt: Date;

    @Column({
        type: DataType.DATE
    })
    declare updatedAt: Date;
}

export interface ISalesDiscount {
    id: string;
    userId: string;
    projectId: string;
    calculationType: 'amount' | 'percentage';
    value: number;
    description?: string;
    createdAt: Date;
    updatedAt: Date;
}
