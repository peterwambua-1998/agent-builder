import {
    Table,
    Model,
    DataType,
    ForeignKey,
    BelongsTo,
    Column
} from 'sequelize-typescript';
import { Agent } from './agent.model';

@Table({
    tableName: 'web_sessions',
    timestamps: true
})
export class WebSession extends Model {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true
    })
    declare id: string;

    @Column({
        type: DataType.STRING(255),
        allowNull: false,
        unique: true
    })
    declare sessionId: string;

    @ForeignKey(() => Agent)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare agentId: string;

    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare projectId: string;

    @Column({
        type: DataType.STRING(255),
        allowNull: false
    })
    declare domain: string;

    @Column({
        type: DataType.STRING(255),
        allowNull: true
    })
    declare userId?: string;

    @Column({
        type: DataType.JSONB,
        allowNull: false,
        defaultValue: {}
    })
    declare variables: Record<string, any>;

    @Column({
        type: DataType.JSONB,
        allowNull: false,
        defaultValue: []
    })
    declare messages: Array<{
        role: 'user' | 'bot';
        content: string;
        timestamp: Date;
        variableSnapshot?: Record<string, any>;
    }>;

    @Column({
        type: DataType.ENUM('active', 'completed', 'abandoned'),
        allowNull: false,
        defaultValue: 'active'
    })
    declare status: 'active' | 'completed' | 'abandoned';

    @Column({
        type: DataType.DATE,
        allowNull: false
    })
    declare expiresAt: Date;

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
    declare userAgent?: string;

    @Column({
        type: DataType.STRING(50),
        allowNull: true
    })
    declare ipAddress?: string;

    @Column({
        type: DataType.DATE,
        allowNull: false,
        defaultValue: DataType.NOW
    })
    declare createdAt: Date;

    @Column({
        type: DataType.DATE,
        allowNull: false,
        defaultValue: DataType.NOW
    })
    declare updatedAt: Date;

    // Relationships
    @BelongsTo(() => Agent, { onDelete: 'CASCADE' })
    agent: Agent;
}
