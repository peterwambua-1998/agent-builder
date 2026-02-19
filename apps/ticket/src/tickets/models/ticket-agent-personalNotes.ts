import {
    Table,
    Column,
    Model,
    DataType,
    ForeignKey,
    BelongsTo
} from 'sequelize-typescript';
import { Ticket } from './ticket.model';

@Table({
    tableName: 'agent_notes',
    timestamps: true
})
export class AgentNote extends Model {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true
    })
    declare id: string;

    @ForeignKey(() => Ticket)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare ticketId: string;

    @BelongsTo(() => Ticket)
    ticket: Ticket;

    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare agentId: string;

    @Column({
        type: DataType.TEXT,
        allowNull: false
    })
    declare note: string;
}
