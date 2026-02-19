import {
    Table,
    Column,
    Model,
    DataType,
    PrimaryKey,
    AutoIncrement,
    ForeignKey,
    BelongsTo,
    AllowNull
} from 'sequelize-typescript';

@Table({
    tableName: 'ticket_categories',
    timestamps: true
})
export class TicketCategory extends Model<TicketCategory> {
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
        type: DataType.BOOLEAN,
        defaultValue: true
    })
    enabled: boolean;

    @Column({
        type: DataType.TEXT,
        allowNull: true
    })
    description: string;

    @ForeignKey(() => TicketCategory)
    @Column({
        type: DataType.INTEGER,
        allowNull: true
    })
    parent: number;

    @BelongsTo(() => TicketCategory, 'parent')
    parentCategory: TicketCategory;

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
