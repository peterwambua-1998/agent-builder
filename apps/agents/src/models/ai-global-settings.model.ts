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
    tableName: 'ai_global_settings',
    timestamps: true
})
export class AIGlobalSettings extends Model {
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
        type: DataType.STRING,
        allowNull: false
    })
    declare businessName: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare aiModel: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare aiLanguage: string;

    @Column({
        type: DataType.DECIMAL(3, 2),
        allowNull: false
    })
    declare temperature: number;

    // Relationships
    @BelongsTo(() => Agent, { onDelete: 'CASCADE' })
    agent: Agent;
}
