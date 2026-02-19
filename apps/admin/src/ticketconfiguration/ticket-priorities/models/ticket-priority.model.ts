import {
    Table,
    Column,
    Model,
    DataType,
    PrimaryKey,
    AutoIncrement,
    AllowNull
} from 'sequelize-typescript';

@Table({
    tableName: 'ticket_priorities',
    timestamps: true
})
export class TicketPriority extends Model<TicketPriority> {
    @PrimaryKey
    @AutoIncrement
    @Column(DataType.INTEGER)
    declare id: number;
    @AllowNull(false)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    userId: string;

    @AllowNull(false)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    projectId: string;
    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    name: string;

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
    description: string;

    @Column({
        type: DataType.INTEGER,
        allowNull: false
    })
    sla: number;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    color: string;

    @Column({
        type: DataType.BOOLEAN,
        defaultValue: true
    })
    enabled: boolean;

    @Column({
        type: DataType.DATE,
        field: 'created_at'
    })
    created_at: Date;

    @Column({
        type: DataType.DATE,
        field: 'updated_at'
    })
    updated_at: Date;
}
