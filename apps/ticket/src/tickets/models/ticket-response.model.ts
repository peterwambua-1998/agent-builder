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
    tableName: 'ticket_responses',
    timestamps: true,
    paranoid: true,
    indexes: [
        { fields: ['ticket_id'] },
        { fields: ['agent_id'] },
        { fields: ['response_date'] },
        { fields: ['response_type'] },
        { fields: ['is_public'] }
    ]
})
export class TicketResponse extends Model {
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
        comment: 'Reference to the ticket this response belongs to'
    })
    declare ticket_id: string;

    @Column({
        type: DataType.UUID,
        allowNull: false,
        comment: 'ID of the agent/admin who created this response'
    })
    declare agent_id: string;

    @Column({
        type: DataType.TEXT,
        allowNull: false,
        validate: {
            notEmpty: true,
            len: [1, 10000]
        },
        comment: 'The response text content'
    })
    declare response_text: string;

    @Column({
        type: DataType.ENUM(
            'internal_note',
            'customer_response',
            'status_update',
            'assignment_note',
            'escalation_note',
            'resolution_note'
        ),
        allowNull: false,
        comment: 'Type of response being created'
    })
    declare response_type: string;

    @Column({
        type: DataType.BOOLEAN,
        allowNull: false,
        defaultValue: false,
        comment: 'Whether this response is visible to the customer'
    })
    declare is_public: boolean;

    @Column({
        type: DataType.DATE,
        allowNull: false,
        defaultValue: DataType.NOW,
        comment: 'When the response was created'
    })
    declare response_date: Date;

    @Column({
        type: DataType.ARRAY(DataType.STRING),
        allowNull: true,
        defaultValue: [],
        comment: 'Attachments specific to this response'
    })
    declare attachments: string[];

    @Column({
        type: DataType.UUID,
        allowNull: true,
        comment: 'Reference to previous response if this is a reply'
    })
    declare parent_response_id: string;

    @Column({
        type: DataType.BOOLEAN,
        allowNull: false,
        defaultValue: false,
        comment: 'Whether this response requires customer attention'
    })
    declare requires_customer_action: boolean;

    @Column({
        type: DataType.DATE,
        allowNull: true,
        comment: 'When the customer should respond by (if applicable)'
    })
    declare customer_response_due: Date;

    @Column({
        type: DataType.JSON,
        allowNull: true,
        comment: 'Additional metadata about the response'
    })
    declare metadata: object;

    @Column({
        type: DataType.BOOLEAN,
        allowNull: false,
        defaultValue: false,
        comment: 'Whether the customer has read this response'
    })
    declare is_read_by_customer: boolean;

    @Column({
        type: DataType.DATE,
        allowNull: true,
        comment: 'When the customer read this response'
    })
    declare read_by_customer_at: Date;

    // Soft delete
    @Column({ type: DataType.DATE })
    declare deletedAt: Date;

    // Relationships
    @BelongsTo(() => Ticket)
    ticket: Ticket;

    // Self-referencing for threaded responses
    @BelongsTo(() => TicketResponse, {
        foreignKey: 'parent_response_id',
        as: 'parentResponse'
    })
    parentResponse: TicketResponse;
}
