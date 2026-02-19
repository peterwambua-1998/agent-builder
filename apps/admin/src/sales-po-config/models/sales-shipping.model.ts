import {
    Table,
    Column,
    Model,
    DataType,
    AllowNull
} from 'sequelize-typescript';

@Table({
    tableName: 'sales_shipping',
    timestamps: true
})
export class SalesShipping extends Model {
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
        type: DataType.STRING,
        allowNull: false
    })
    declare companyName: string;

    @AllowNull(false)
    @Column({
        type: DataType.DECIMAL(10, 2),
        allowNull: false
    })
    declare price: number;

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

export interface ISalesShipping {
    id: string;
    userId: string;
    projectId: string;
    companyName: string;
    price: number;
    description?: string;
    createdAt: Date;
    updatedAt: Date;
}
