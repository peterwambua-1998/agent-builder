import {
    Table,
    Column,
    Model,
    DataType,
    PrimaryKey,
    Default,
    CreatedAt
} from 'sequelize-typescript';

@Table({
    tableName: 'client_sessions',
    timestamps: true,
    updatedAt: false
})
export class ClientSession extends Model<ClientSession> {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column({ type: DataType.UUID })
    declare id: string;

    @Column({
        type: DataType.UUID,
        allowNull: true,
        field: 'contact_id'
    })
    declare contactId: string | null;

    @Column({
        type: DataType.STRING,
        allowNull: false
    })
    declare email: string;

    @Column({
        type: DataType.TEXT,
        allowNull: false
    })
    declare token: string;

    @Column({
        type: DataType.DATE,
        allowNull: false,
        field: 'expires_at'
    })
    declare expiresAt: Date;
}
