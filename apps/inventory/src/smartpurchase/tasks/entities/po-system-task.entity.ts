import {
    Table,
    Column,
    Model,
    DataType,
    CreatedAt,
    AllowNull
} from 'sequelize-typescript';

export enum TaskType {
    GENERATE_SUGGESTIONS = 'generate_suggestions',
    AUTO_APPROVE = 'auto_approve',
    AUTO_ORDER = 'auto_order',
    SEND_REMINDERS = 'send_reminders',
    UPDATE_SUPPLIER_RATINGS = 'update_supplier_ratings'
}

export enum TaskStatus {
    PENDING = 'pending',
    IN_PROGRESS = 'in_progress',
    COMPLETED = 'completed',
    FAILED = 'failed'
}

export interface POSystemTaskCreationAttrs {
    task_type: TaskType;
    parameters?: any;
    projectId: string;
    scheduled_at: Date;
    status?: TaskStatus;
    result?: any;
    userId: string;
    started_at?: Date;
    completed_at?: Date;
}

@Table({
    tableName: 'po_system_tasks',
    timestamps: true
})
export class POSystemTask extends Model<
    POSystemTask,
    POSystemTaskCreationAttrs
> {
    @Column({
        type: DataType.UUID,
        primaryKey: true,
        defaultValue: DataType.UUIDV4
    })
    declare id: string;

    @AllowNull(false)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    projectId: string;

    @AllowNull(false)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    userId: string;

    @Column({
        type: DataType.ENUM(...Object.values(TaskType)),
        allowNull: false
    })
    task_type: TaskType;

    @Column({
        type: DataType.ENUM(...Object.values(TaskStatus)),
        defaultValue: TaskStatus.PENDING
    })
    status: TaskStatus;

    @Column({
        type: DataType.JSON,
        allowNull: true
    })
    parameters?: any;

    @Column({
        type: DataType.JSON,
        allowNull: true
    })
    result?: any;

    @Column({
        type: DataType.DATE,
        allowNull: false
    })
    scheduled_at: Date;

    @Column({
        type: DataType.DATE,
        allowNull: true
    })
    started_at?: Date;

    @Column({
        type: DataType.DATE,
        allowNull: true
    })
    completed_at?: Date;

    @CreatedAt
    declare created_at: Date;
}
