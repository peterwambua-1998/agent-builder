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
    tableName: 'flow',
    timestamps: true
})
export class Flow extends Model {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true
    })
    declare id: string;

    @ForeignKey(() => Agent)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare agentId: string;

    @BelongsTo(() => Agent)
    agent: Agent;

    @Column({
        type: DataType.STRING
    })
    declare currentCard: string;

    @Column({
        type: DataType.STRING
    })
    declare childIndex: string;

    @Column({
        type: DataType.STRING
    })
    declare conversationId: string;
}
