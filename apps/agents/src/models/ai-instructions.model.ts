import {
    BelongsTo,
    Column,
    DataType,
    ForeignKey,
    Model,
    Table
} from 'sequelize-typescript';
import { Agent } from './agent.model';

@Table({
    tableName: 'ai_instructions',
    timestamps: true
})
export class AiInstructions extends Model {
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

    @Column({
        type: DataType.TEXT,
        allowNull: false
    })
    declare instruction: string;

    // Relationships
    @BelongsTo(() => Agent, { onDelete: 'CASCADE' })
    agent: Agent;
}
