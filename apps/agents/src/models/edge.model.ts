import {
    Table,
    Column,
    Model,
    DataType,
    ForeignKey,
    BelongsTo
} from 'sequelize-typescript';
import { Agent } from './agent.model';

@Table({
    tableName: 'Edge',
    timestamps: true // Assuming no timestamps based on the provided model
})
export class Edge extends Model {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true,
        allowNull: false
    })
    declare id: string;

    @ForeignKey(() => Agent)
    @Column({
        type: DataType.UUID
    })
    declare agentId: string;

    @BelongsTo(() => Agent)
    declare agent: Agent;

    @Column({
        type: DataType.TEXT
    })
    declare source: string;

    @Column({
        type: DataType.STRING
    })
    declare edgeId: string;

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
    declare sourceHandle: string;

    @Column({
        type: DataType.TEXT
    })
    declare target: string;

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
    declare targetHandle: string;
}
