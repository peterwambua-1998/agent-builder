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
    tableName: 'sms_sessions',
    timestamps: true
})
export class SmsSession extends Model {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true
    })
    declare id: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare phoneNumber: string; // User's phone number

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

    @BelongsTo(() => Agent)
    agent: Agent;
}
