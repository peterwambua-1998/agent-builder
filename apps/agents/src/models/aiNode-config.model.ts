import { Table, Column, Model, DataType } from 'sequelize-typescript';

@Table({
    tableName: 'AINodeConfig',
    timestamps: false // Assuming no timestamps based on the provided model
})
export class AINodeConfig extends Model {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true,
        allowNull: false
    })
    declare id: string;

    @Column({
        type: DataType.TEXT
    })
    declare nodeId: string;

    @Column({
        type: DataType.INTEGER
    })
    declare index: number;

    @Column({
        type: DataType.UUID
    })
    declare dataSourceId: string;
}
