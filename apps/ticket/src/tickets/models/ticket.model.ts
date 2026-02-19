import {
    BeforeCreate,
    BelongsTo,
    Column,
    DataType,
    ForeignKey,
    Model,
    Table,
    HasMany
} from 'sequelize-typescript';

import { Channel } from '../../channel/channel.model';
import { TicketFeedback } from './ticket-feedback.model';
import { TicketResponse } from './ticket-response.model';
import { Op } from 'sequelize';

@Table({
    tableName: 'tickets',
    timestamps: true,
    paranoid: true, // Enables soft deletes
    indexes: [
        { fields: ['status_id'] },
        { fields: ['priority_id'] },
        { fields: ['requester_phone'] },
        { fields: ['ticket_number'] },
        { fields: ['due_date'] }
    ]
})
export class Ticket extends Model {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true
    })
    declare id: string;

    // User Information
    @Column({
        type: DataType.UUID,
        allowNull: true,
        comment: 'ID of the user who created the ticket'
    })
    declare user_id: string;

    @Column({
        type: DataType.UUID,
        allowNull: true,
        comment: 'ID of the project where the ticket was created'
    })
    declare project_id: string;

    @Column({
        type: DataType.UUID,
        allowNull: true,
        comment: 'Shift ID for scheduling context'
    })
    declare shift_id: string;

    // Requester Information (for external/guest users)
    @Column({
        type: DataType.STRING(100),
        allowNull: true,
        validate: {
            len: [2, 100]
        }
    })
    declare requester_name: string;

    @Column({
        type: DataType.STRING(20),
        allowNull: true,
        validate: {
            is: /^[+]?[\d\s-()]+$/
        }
    })
    declare requester_phone: string;

    @Column({
        type: DataType.STRING(255),
        allowNull: true,
        validate: {
            isEmail: true
        }
    })
    declare requester_email: string;

    // Ticket Content - Required fields
    @Column({
        type: DataType.STRING(500),
        allowNull: false,
        validate: {
            notEmpty: true,
            len: [0, 500]
        }
    })
    declare subject: string;

    @Column({
        type: DataType.TEXT,
        allowNull: false,
        validate: {
            notEmpty: true,
            len: [0, 5000]
        }
    })
    declare description: string;

    // Classification

    @Column({
        type: DataType.STRING(255),
        allowNull: true
    })
    declare category_id: string;

    @Column({
        type: DataType.STRING(255),
        allowNull: true
    })
    declare priority_id: string;

    @Column({
        type: DataType.INTEGER,
        allowNull: true
    })
    declare status_id: number;

    // Timing
    @Column({
        type: DataType.STRING(50),
        allowNull: true
    })
    declare due_date: string;

    @Column({
        type: DataType.DATE,
        allowNull: true,
        comment: 'When the ticket was first responded to'
    })
    declare first_response_at: Date;

    @Column({
        type: DataType.DATE,
        allowNull: true,
        comment: 'When the ticket was resolved'
    })
    declare resolved_at: Date;

    @Column({
        type: DataType.DATE,
        allowNull: true,
        comment: 'When the ticket was closed'
    })
    declare closed_at: Date;

    @Column({
        type: DataType.DATE,
        allowNull: true,
        comment: 'When the last automated follow-up was sent'
    })
    declare last_auto_followup_at: Date;

    // Files and Additional Info
    @Column({
        type: DataType.ARRAY(DataType.STRING),
        allowNull: true,
        defaultValue: []
    })
    declare attachments: string[];

    // Channel and Assignment
    @ForeignKey(() => Channel)
    @Column({
        type: DataType.UUID,
        allowNull: true
    })
    declare channel_id: string;

    @Column({
        type: DataType.JSON,
        allowNull: true,
        comment: 'Agent assigned to this ticket (object with id and name)'
    })
    declare assigned_to: { id: string; name: string };

    @Column({
        type: DataType.JSON,
        allowNull: true,
        comment:
            'Team/department assigned to this ticket (object with id and name)'
    })
    declare assigned_team: { id: string; name: string };

    // Customer Experience - Moved to separate TicketFeedback table
    // satisfaction_rating and customer_feedback are now handled by TicketFeedback model

    // Tracking
    @Column({
        type: DataType.STRING(50),
        allowNull: false,
        unique: true,
        comment: 'Human-readable ticket number (e.g., TKT-2024-001)'
    })
    declare ticket_number: string;

    @Column({
        type: DataType.INTEGER,
        defaultValue: 0,
        comment: 'Number of times ticket was escalated'
    })
    declare escalation_count: number;

    @Column({
        type: DataType.BOOLEAN,
        defaultValue: false,
        comment: 'Whether this ticket is urgent/escalated'
    })
    declare is_escalated: boolean;

    @Column({ type: DataType.DATE })
    declare deletedAt: Date;

    // remarks
    @Column({
        type: DataType.TEXT,
        allowNull: true,
        comment: 'Internal remarks or notes about the ticket'
    })
    declare remarks: string;

    // Relationships
    @BelongsTo(() => Channel)
    channel: Channel;

    // New relationships to separate feedback and response tables
    @HasMany(() => TicketFeedback)
    feedback: TicketFeedback[];

    @HasMany(() => TicketResponse)
    responses: TicketResponse[];
}
