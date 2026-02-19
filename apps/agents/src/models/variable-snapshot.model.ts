import {
    Table,
    Column,
    Model,
    DataType,
    ForeignKey,
    BelongsTo
} from 'sequelize-typescript';
import { WorkflowExecution } from './workflow-execution.model';
import { ConversationMessage } from './conversation-message.model';
import { Variable } from './variable.model';

@Table({
    tableName: 'variable_snapshot',
    timestamps: false
})
export class VariableSnapshot extends Model {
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

    @ForeignKey(() => ConversationMessage)
    @Column({
        type: DataType.UUID,
        allowNull: true
    })
    declare messageId: string;

    @ForeignKey(() => Variable)
    @Column({
        type: DataType.UUID,
        allowNull: true
    })
    declare variableId: string;

    @Column({
        type: DataType.STRING(255),
        allowNull: false
    })
    declare variableName: string;

    @Column({
        type: DataType.JSONB,
        allowNull: false
    })
    declare value: any;

    @Column({
        type: DataType.DATE,
        allowNull: false,
        defaultValue: DataType.NOW
    })
    declare capturedAt: Date;

    @Column({
        type: DataType.ENUM(
            'user_input',
            'cart_update',
            'form_submission',
            'ai_response',
            'system'
        ),
        allowNull: false
    })
    declare captureReason:
        | 'user_input'
        | 'cart_update'
        | 'form_submission'
        | 'ai_response'
        | 'system';

    // Relationships
    @BelongsTo(() => WorkflowExecution, { onDelete: 'CASCADE' })
    execution: WorkflowExecution;

    @BelongsTo(() => ConversationMessage, { onDelete: 'SET NULL' })
    message: ConversationMessage;

    @BelongsTo(() => Variable, { onDelete: 'SET NULL' })
    variable: Variable;
}
