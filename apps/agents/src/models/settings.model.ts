import { Column, DataType, Model, Table } from 'sequelize-typescript';

@Table({
    tableName: 'settings',
    timestamps: true
})
export class Settings extends Model {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true
    })
    declare id: string;

    @Column({
        type: DataType.UUID
    })
    declare agentId: string;

    @Column({
        type: DataType.STRING
    })
    declare temperature: string;

    @Column({
        type: DataType.DECIMAL(3, 2)
    })
    declare delay: string;
}
