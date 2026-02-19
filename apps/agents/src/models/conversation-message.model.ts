import {
    Table,
    Column,
    Model,
    DataType,
    ForeignKey,
    BelongsTo
} from 'sequelize-typescript';
import { WorkflowExecution } from './workflow-execution.model';

@Table({
    tableName: 'conversation_message',
    timestamps: false
})
export class ConversationMessage extends Model {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true
    })
    declare id: string;

    @ForeignKey(() => WorkflowExecution)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare executionId: string;

    @Column({
        type: DataType.INTEGER,
        allowNull: false
    })
    declare sequenceNumber: number;

    @Column({
        type: DataType.ENUM('bot', 'user'),
        allowNull: false
    })
    declare role: 'bot' | 'user';

    @Column({
        type: DataType.JSONB,
        allowNull: false
    })
    declare content: any;

    @Column({
        type: DataType.STRING(50),
        allowNull: false
    })
    declare componentType: string;

    @Column({
        type: DataType.STRING(255),
        allowNull: true
    })
    declare nodeId: string;

    @Column({
        type: DataType.STRING(50),
        allowNull: true
    })
    declare nodeType: string;

    @Column({
        type: DataType.JSONB,
        allowNull: false,
        defaultValue: {}
    })
    declare metadata: any;

    @Column({
        type: DataType.DATE,
        allowNull: false,
        defaultValue: DataType.NOW
    })
    declare timestamp: Date;

    // Relationships
    @BelongsTo(() => WorkflowExecution, { onDelete: 'CASCADE' })
    execution: WorkflowExecution;
}
