import { Table, Column, Model, DataType } from 'sequelize-typescript';

@Table({ tableName: 'ticket_configs' })
export class TicketConfig extends Model {
    @Column({
        type: DataType.UUID,
        defaultValue: DataType.UUIDV4,
        primaryKey: true
    })
    declare id: string;

    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare user_id: string;

    @Column({
        type: DataType.UUID,
        allowNull: true
    })
    declare project_id: string;

    @Column({
        type: DataType.INTEGER,
        defaultValue: 10
    })
    declare max_tickets_per_agent: number;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare clientDomainName: string;

    @Column({
        type: DataType.STRING,
        allowNull: true,
        defaultValue: '#8c55e4ff'
    })
    declare linkColor: string;

    @Column({
        type: DataType.STRING,
        allowNull: true,
        defaultValue: '#008000' // ✅ Default Primary color
    })
    declare primaryColor: string;

    @Column({
        type: DataType.STRING,
        allowNull: true,
        defaultValue: '#FF0000' // ✅ Default Secondary color
    })
    declare secondaryColor: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare ticketName: string;

    @Column({
        type: DataType.STRING,
        allowNull: true,
        defaultValue: '#90EE90' // ✅ Default Button color
    })
    declare buttonColor: string;

    @Column({
        type: DataType.STRING,
        allowNull: true
    })
    declare logo: string;
}
