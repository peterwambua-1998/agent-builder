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
    tableName: 'ticket_statuses',
    timestamps: true
})
export class TicketStatus extends Model<TicketStatus> {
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
        type: DataType.TEXT,
        allowNull: true
    })
    description: string;

    @Column({
        type: DataType.BOOLEAN,
        allowNull: true
    })
    is_closed: boolean;

    @Column({
        type: DataType.BOOLEAN,
        defaultValue: false
    })
    isDefault: boolean;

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
