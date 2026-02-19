import {
    Model,
    Table,
    Column,
    DataType,
    PrimaryKey,
    Default,
    BelongsTo,
    ForeignKey
} from 'sequelize-typescript';
import { Ticket } from '../../tickets/models/ticket.model';

@Table({ tableName: 'sla_trackers', timestamps: true })
export class SLATracker extends Model {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column(DataType.UUID)
    declare id: string;

    @ForeignKey(() => Ticket)
    @Column({ type: DataType.UUID, allowNull: false })
    declare ticketId: string;

    @Column({ type: DataType.UUID, allowNull: false })
    declare policyId: string;

    @Column({ type: DataType.UUID, allowNull: false })
    declare projectId: string;

    @Column({ type: DataType.DATE })
    declare firstResponseDueAt: Date;

    @Column({ type: DataType.DATE })
    declare firstResponseAt: Date;

    @Column({
        type: DataType.ENUM,
        values: ['pending', 'met', 'breached'],
        defaultValue: 'pending'
    })
    declare firstResponseStatus: 'pending' | 'met' | 'breached';

    @Column({ type: DataType.DATE })
    declare resolutionDueAt: Date;

    @Column({ type: DataType.DATE })
    declare resolutionAt: Date;

    @Column({
        type: DataType.ENUM,
        values: ['pending', 'met', 'breached'],
        defaultValue: 'pending'
    })
    declare resolutionStatus: 'pending' | 'met' | 'breached';

    @Column({ type: DataType.DATE })
    declare escalationDueAt: Date;

    @Column({ type: DataType.BOOLEAN, defaultValue: false })
    declare escalated: boolean;

    @Column({ type: DataType.DATE })
    declare escalatedAt: Date;

    @Column({ type: DataType.BOOLEAN, defaultValue: false })
    declare isPaused: boolean;

    @Column({ type: DataType.DATE, allowNull: true })
    declare pausedAt: Date | null;

    @Column({ type: DataType.INTEGER, defaultValue: 0 })
    declare totalPausedMinutes: number;

    @Column({ type: DataType.JSON })
    declare pauseHistory: Array<{
        pausedAt: Date;
        resumedAt: Date;
        reason: string;
        durationMinutes: number;
    }>;

    @Column({ type: DataType.FLOAT, defaultValue: 0 })
    declare firstResponsePercentage: number;

    @Column({ type: DataType.FLOAT, defaultValue: 0 })
    declare resolutionPercentage: number;

    // Relationships
    @BelongsTo(() => Ticket)
    ticket: Ticket;
}
