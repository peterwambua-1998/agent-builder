import {
    Table,
    Column,
    Model,
    DataType,
    PrimaryKey,
    Default,
    ForeignKey,
    BelongsTo,
    CreatedAt,
    UpdatedAt
} from 'sequelize-typescript';
import { Call } from './call.model';

export enum QueuePriority {
    HIGH = 'high',
    MEDIUM = 'medium',
    LOW = 'low'
}

export enum QueueStatus {
    QUEUED = 'queued',
    ASSIGNED = 'assigned',
    ANSWERED = 'answered',
    ABANDONED = 'abandoned',
    TIMEOUT = 'timeout',
    REMOVED = "REMOVED"
}

@Table({
    tableName: 'call_queues',
    timestamps: true
})
export class CallQueue extends Model {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column(DataType.UUID)
    declare id: string;

    @ForeignKey(() => Call)
    @Column({
    type: DataType.STRING, 
    allowNull: false,
    })
    declare callId: string;

    @BelongsTo(() => Call)
    declare call: Call;

    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare projectId: string;

    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare userId: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare phoneNumber: string;

    @Column({
        type: DataType.ENUM(...Object.values(QueuePriority)),
        allowNull: false,
        defaultValue: QueuePriority.MEDIUM
    })
    declare priority: QueuePriority;

    @Column({
        type: DataType.ENUM(...Object.values(QueueStatus)),
        allowNull: false,
        defaultValue: QueueStatus.QUEUED
    })
    declare status: QueueStatus;

    @Column({
        type: DataType.INTEGER,
        allowNull: false,
        defaultValue: 0,
        comment: 'Position in queue (1-based)'
    })
    declare  position: number;

    @Column({
        type: DataType.INTEGER,
        allowNull: true,
        comment: 'Estimated wait time in seconds'
    })
    declare estimatedWait: number;

    @Column({
        type: DataType.DATE,
        allowNull: false,
        defaultValue: DataType.NOW
    })
    declare queuedAt: Date;

    @Column({
        type: DataType.DATE,
        allowNull: true
    })
    declare assignedAt: Date;

    @Column({
        type: DataType.DATE,
        allowNull: true
    })
    declare answeredAt: Date;

    @Column({
        type: DataType.DATE,
        allowNull: true
    })
    declare removedAt: Date;

    @Column({
        type: DataType.UUID,
        allowNull: true,
        comment: 'Agent ID when call is assigned'
    })
    declare assignedAgentId: string;

    @Column({
        type: DataType.INTEGER,
        allowNull: false,
        defaultValue: 0,
        comment: 'Total wait time in seconds'
    })
   declare  waitTime: number;

    @Column({
        type: DataType.JSONB,
        allowNull: true,
        defaultValue: {}
    })
   declare metadata: Record<string, any>;

    @CreatedAt
    declare createdAt: Date;

    @UpdatedAt
    declare updatedAt: Date;
}