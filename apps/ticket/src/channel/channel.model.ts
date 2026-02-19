import { Column, DataType, HasMany, Model, Table } from 'sequelize-typescript';
import { Ticket } from '../tickets/models/ticket.model';

@Table({ tableName: 'channels' })
export class Channel extends Model {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true
    })
    declare id: string;

    @Column({
        type: DataType.STRING
    })
    declare name: string;

    @Column({
        type: DataType.STRING
    })
    declare color: string;

    @Column({
        type: DataType.TEXT
    })
    declare description: string;

    @Column({
        type: DataType.BOOLEAN,
        defaultValue: false
    })
    declare active: boolean;

    // Relationships
    @HasMany(() => Ticket)
    tickets: Ticket[];
}
