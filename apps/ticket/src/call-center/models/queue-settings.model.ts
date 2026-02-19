import {
    Table,
    Column,
    Model,
    DataType,
    PrimaryKey,
    Default,
    CreatedAt,
    UpdatedAt
} from 'sequelize-typescript';

@Table({
    tableName: 'queue_settings',
    timestamps: true
})
export class QueueSettings extends Model {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column(DataType.UUID)
    declare id: string;

    @Column({
        type: DataType.UUID,
        allowNull: false,
        unique: true
    })
    declare projectId: string;

    @Column({
        type: DataType.INTEGER,
        allowNull: false,
        defaultValue: 20,
        comment: 'Maximum number of calls in queue'
    })
    declare maxQueueSize: number;

    @Column({
        type: DataType.INTEGER,
        allowNull: false,
        defaultValue: 600,
        comment: 'Maximum wait time in seconds (default: 10 minutes)'
    })
    declare maxWaitTime: number;

    @Column({
        type: DataType.INTEGER,
        allowNull: false,
        defaultValue: 30,
        comment: 'Average handling time per call in seconds'
    })
    declare averageHandlingTime: number;

    @Column({
        type: DataType.BOOLEAN,
        allowNull: false,
        defaultValue: true,
        comment: 'Enable priority-based routing'
    })
    declare priorityRoutingEnabled: boolean;

    @Column({
        type: DataType.BOOLEAN,
        allowNull: false,
        defaultValue: true,
        comment: 'Auto-assign calls to available agents'
    })
    declare autoAssignEnabled: boolean;

    @Column({
        type: DataType.JSONB,
        allowNull: true,
        defaultValue: {
            vip: 'high',
            returning: 'medium',
            new: 'low'
        },
        comment: 'Priority rules based on caller type'
    })
    declare priorityRules: Record<string, string>;

    @Column({
        type: DataType.STRING,
        allowNull: true,
        comment: 'URL for hold music or message'
    })
    declare holdMusicUrl: string;

    @Column({
        type: DataType.STRING,
        allowNull: true,
        comment: 'Welcome message for queued callers'
    })
    declare welcomeMessage: string;

    @Column({
        type: DataType.INTEGER,
        allowNull: false,
        defaultValue: 60,
        comment: 'Interval to update caller position (seconds)'
    })
    declare positionUpdateInterval: number;

    @Column({
        type: DataType.BOOLEAN,
        allowNull: false,
        defaultValue: true,
        comment: 'Offer callback option to callers'
    })
    declare callbackEnabled: boolean;

    @Column({
        type: DataType.INTEGER,
        allowNull: false,
        defaultValue: 180,
        comment: 'Offer callback after X seconds in queue'
    })
    declare callbackThreshold: number;

    @CreatedAt
    declare createdAt: Date;

    @UpdatedAt
    declare updatedAt: Date;
}