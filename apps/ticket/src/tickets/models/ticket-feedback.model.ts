import {
    BelongsTo,
    Column,
    DataType,
    ForeignKey,
    Model,
    Table
} from 'sequelize-typescript';
import { Ticket } from './ticket.model';

@Table({
    tableName: 'ticket_feedback',
    timestamps: true,
    paranoid: true,
    indexes: [
        { fields: ['ticket_id'] },
        { fields: ['feedback_date'] },
        { fields: ['satisfaction_rating'] }
    ]
})
export class TicketFeedback extends Model {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true
    })
    declare id: string;

    @ForeignKey(() => Ticket)
    @Column({
        type: DataType.UUID,
        allowNull: false,
        comment: 'Reference to the ticket this feedback belongs to'
    })
    declare ticket_id: string;

    @Column({
        type: DataType.INTEGER,
        allowNull: true,
        comment: 'Customer satisfaction rating (1-5 stars)'
    })
    declare satisfaction_rating: number;

    @Column({
        type: DataType.TEXT,
        allowNull: true,
        validate: {
            len: [1, 2000]
        },
        comment: 'Customer feedback text'
    })
    declare feedback_text: string;

    @Column({
        type: DataType.ENUM(
            'resolution',
            'service',
            'communication',
            'speed',
            'general',
            'service_quality',
            'response_time',
            'agent_performance',
            'overall_experience'
        ),
        allowNull: false,
        defaultValue: 'general',
        comment: 'Type of feedback being provided'
    })
    declare feedback_type: string;

    @Column({
        type: DataType.DATE,
        allowNull: false,
        defaultValue: DataType.NOW,
        comment: 'When the feedback was submitted'
    })
    declare feedback_date: Date;

    @Column({
        type: DataType.STRING(255),
        allowNull: true,
        comment: 'Customer email (if different from ticket requester)'
    })
    declare customer_email: string;

    @Column({
        type: DataType.STRING(100),
        allowNull: true,
        comment: 'Customer name (if different from ticket requester)'
    })
    declare customer_name: string;

    @Column({
        type: DataType.BOOLEAN,
        allowNull: false,
        defaultValue: true,
        comment: 'Whether this feedback is visible to the customer'
    })
    declare is_public: boolean;

    @Column({
        type: DataType.JSON,
        allowNull: true,
        comment: 'Additional metadata about the feedback submission'
    })

    declare metadata: object;

    @Column({
        type: DataType.ARRAY(DataType.STRING),
        allowNull: true,
        defaultValue: []
    })
    declare attachments: string[];

    // Soft delete
    @Column({ type: DataType.DATE })
    declare deletedAt: Date;

    // Relationships
    @BelongsTo(() => Ticket)
    ticket: Ticket;
}
