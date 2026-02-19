import {
    Table,
    Column,
    Model,
    DataType,
    ForeignKey,
    BelongsTo,
    Index
} from 'sequelize-typescript';
import { Lead } from './lead.model';

export enum FollowUpChannel {
    EMAIL = 'EMAIL',
    CALL = 'CALL',
    SMS = 'SMS',
    WHATSAPP = 'WHATSAPP'
}

export enum FollowUpPriority {
    LOW = 'LOW',
    MEDIUM = 'MEDIUM',
    HIGH = 'HIGH'
}

export enum FollowUpStatus {
    SCHEDULED = 'SCHEDULED',
    IN_PROGRESS = 'IN_PROGRESS',
    COMPLETED = 'COMPLETED',
    MISSED = 'MISSED',
    CANCELLED = 'CANCELLED'
}

@Table({
    tableName: 'lead_follow_ups',
    timestamps: true,
    indexes: [
        { fields: ['scheduledDate'] },
        { fields: ['status'] },
        { fields: ['assignedTo'] }
    ]
})
export class LeadFollowUp extends Model {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true
    })
    declare id: string;

    @ForeignKey(() => Lead)
    @Index
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare leadId: string;

    @BelongsTo(() => Lead)
    declare lead: Lead;

    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    @Index
    declare assignedTo: string; // User/Agent ID

    @Column({
        type: DataType.ENUM(...Object.values(FollowUpChannel)),
        allowNull: false
    })
    declare channel: FollowUpChannel;

    @Column({
        type: DataType.DATE,
        allowNull: false
    })
    @Index
    declare scheduledDate: Date;

    @Column({
        type: DataType.INTEGER,
        allowNull: true,
        comment: 'Reminder time in minutes before scheduled date'
    })
    declare reminderMinutes: number;

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
    declare notes: string;

    @Column({
        type: DataType.ENUM(...Object.values(FollowUpPriority)),
        defaultValue: FollowUpPriority.MEDIUM
    })
    declare priority: FollowUpPriority;

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
    declare expectedOutcome: string;

    @Column({
        type: DataType.ENUM(...Object.values(FollowUpStatus)),
        defaultValue: FollowUpStatus.SCHEDULED
    })
    @Index
    declare status: FollowUpStatus;

    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare createdBy: string;

    @Column({
        type: DataType.DATE,
        allowNull: true
    })
    declare completedAt: Date;

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
    declare completionNotes: string;

    @Column({
        type: DataType.JSON,
        allowNull: true,
        defaultValue: {}
    })
    declare metadata: {
        actualOutcome?: string;
        duration?: number; // in minutes for calls/meetings
        nextFollowUpScheduled?: boolean;
        reminderSent?: boolean;
        reminderSentAt?: Date;
    };
}
