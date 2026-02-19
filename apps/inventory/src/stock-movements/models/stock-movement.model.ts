import { Column, DataType, Model, Table } from 'sequelize-typescript';

@Table
export class StockMovement extends Model {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true,
        allowNull: false
    })
    declare id: string;

    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare projectId: string;

    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare variant_id: string;

    @Column({
        type: DataType.DECIMAL(10, 2),
        allowNull: false
    })
    declare quantity: number;

    @Column
    declare reference_type: string;

    @Column(DataType.UUID)
    declare reference_id: string;

    @Column(DataType.TEXT)
    declare notes: string;

    @Column(DataType.UUID)
    declare created_by: string;

    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare userId: string;

    declare project?: any;
    declare variant?: any;
}
