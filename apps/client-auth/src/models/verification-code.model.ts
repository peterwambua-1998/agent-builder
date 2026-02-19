import {
    Table,
    Column,
    Model,
    DataType,
    PrimaryKey,
    Default,
    CreatedAt,
    ForeignKey,
    BelongsTo
} from 'sequelize-typescript';

@Table({
    tableName: 'client_verification_codes',
    timestamps: true,
    updatedAt: false
})
export class ClientVerificationCode extends Model<ClientVerificationCode> {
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
        type: DataType.STRING(6),
        allowNull: false
    })
    declare code: string;

    @Column({
        type: DataType.DATE,
        allowNull: false,
        field: 'expires_at'
    })
    declare expiresAt: Date;

    @Default(false)
    @Column({
        type: DataType.BOOLEAN,
        allowNull: false,
        field: 'is_used'
    })
    declare isUsed: boolean;
}
