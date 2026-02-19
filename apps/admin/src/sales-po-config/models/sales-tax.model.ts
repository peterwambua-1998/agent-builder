import {
    Table,
    Column,
    Model,
    DataType,
    AllowNull
} from 'sequelize-typescript';

@Table({
    tableName: 'sales_tax',
    timestamps: true
})
export class SalesTax extends Model {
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
    declare taxType: string;

    @AllowNull(false)
    @Column({
        type: DataType.DECIMAL(5, 2),
        allowNull: false
    })
    declare percentage: number;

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

export interface ISalesTax {
    id: string;
    userId: string;
    projectId: string;
    taxType: string;
    percentage: number;
    description?: string;
    createdAt: Date;
    updatedAt: Date;
}
