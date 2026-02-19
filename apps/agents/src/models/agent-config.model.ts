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
    tableName: 'agent_config',
    timestamps: true
})
export class AgentConfig extends Model {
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
        allowNull: true
    })
    declare botAvatar: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare chatIcon: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare primaryColor: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare secondaryColor: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare interfaceWidth: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare messageBubbleStyle: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare fontSize: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare headerTitle: string;

    @Column({
        type: DataType.DECIMAL(3, 1),
        defaultValue: 0.0
    })
    declare messageDelaySeconds: number;

    @Column({
        type: DataType.STRING,
        allowNull: true,
        defaultValue: 'floating'
    })
    declare displayType: string;

    // Relationships
    @BelongsTo(() => Agent)
    agent: Agent;
}
