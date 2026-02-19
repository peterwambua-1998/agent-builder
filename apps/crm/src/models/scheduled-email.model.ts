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

export enum ScheduledEmailStatus {
    PENDING = 'PENDING',
    SENT = 'SENT',
    FAILED = 'FAILED',
    CANCELLED = 'CANCELLED'
}

@Table({
    tableName: 'scheduled_emails',
    timestamps: true
})
export class ScheduledEmail extends Model {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true
    })
    declare id: string;

    @ForeignKey(() => Lead)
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
    declare createdBy: string;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare subject: string;

    @Column({
        type: DataType.TEXT,
        allowNull: false
    })
    declare body: string;

    @Column({
        type: DataType.BOOLEAN,
        defaultValue: false
    })
    declare isHtml: boolean;

    @Column({
        type: DataType.DATE,
        allowNull: false
    })
    declare scheduledAt: Date;

    @Column({
        type: DataType.ENUM(...Object.values(ScheduledEmailStatus)),
        defaultValue: ScheduledEmailStatus.PENDING
    })
    declare status: ScheduledEmailStatus;

    @Column({
        type: DataType.DATE,
        allowNull: true
    })
    declare sentAt: Date;

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
    declare errorMessage: string;

    @Column({
        type: DataType.JSON,
        allowNull: true,
        defaultValue: {}
    })
    declare metadata: {
        templateType?: string;
        templateVariables?: Record<string, any>;
        retryCount?: number;
        originalScheduledAt?: Date;
        cancelledBy?: string;
        cancelledAt?: Date;
        emailThreadId?: string;
    };

    @Column({
        type: DataType.INTEGER,
        defaultValue: 0
    })
    declare retryCount: number;

    @Column({
        type: DataType.DATE,
        allowNull: true
    })
    declare nextRetryAt: Date;
}
