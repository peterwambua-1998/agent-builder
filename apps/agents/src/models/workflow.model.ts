import { Table, Column, Model, DataType } from 'sequelize-typescript';

@Table({
    tableName: 'workflows',
    timestamps: true
})
export class Workflow extends Model {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true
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
    declare agentId: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare name: string;

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
    declare description: string;

    @Column({
        type: DataType.JSON,
        allowNull: false
    })
    declare nodes: any[];

    @Column({
        type: DataType.JSON,
        allowNull: false
    })
    declare edges: any[];

    @Column({
        type: DataType.JSON,
        allowNull: false,
        defaultValue: []
    })
    declare variables: any[];

    @Column({
        type: DataType.STRING,
        allowNull: false,
        defaultValue: '1.0.0'
    })
    declare version: string;

    @Column({
        type: DataType.BOOLEAN,
        allowNull: false,
        defaultValue: true
    })
    declare isActive: boolean;
}
