import {
    Table,
    Column,
    Model,
    DataType,
    ForeignKey,
    BelongsTo,
    HasMany
} from 'sequelize-typescript';
import { Agent } from './agent.model';
import { Workflow } from './workflow.model';

@Table({
    tableName: 'workflow_execution',
    timestamps: true
})
export class WorkflowExecution extends Model {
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

    @ForeignKey(() => Workflow)
    @Column({
        type: DataType.UUID,
        allowNull: true
    })
    declare workflowId: string;

    @Column({
        type: DataType.STRING(255),
        allowNull: false,
        unique: true
    })
    declare sessionId: string;

    @Column({
        type: DataType.STRING(255),
        allowNull: false
    })
    declare userId: string;

    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare projectId: string;

    @Column({
        type: DataType.ENUM('running', 'completed', 'error', 'abandoned'),
        allowNull: false
    })
    declare status: 'running' | 'completed' | 'error' | 'abandoned';

    @Column({
        type: DataType.DATE,
        allowNull: false,
        defaultValue: DataType.NOW
    })
    declare startedAt: Date;

    @Column({
        type: DataType.DATE,
        allowNull: true
    })
    declare completedAt: Date;

    @Column({
        type: DataType.JSONB,
        allowNull: false,
        defaultValue: []
    })
    declare executionPath: any[];

    @Column({
        type: DataType.JSONB,
        allowNull: false,
        defaultValue: {}
    })
    declare metadata: any;

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
    declare errorMessage: string;

    // Relationships
    @BelongsTo(() => Agent, { onDelete: 'CASCADE' })
    agent: Agent;

    @BelongsTo(() => Workflow, { onDelete: 'SET NULL' })
    workflow: Workflow;
}
