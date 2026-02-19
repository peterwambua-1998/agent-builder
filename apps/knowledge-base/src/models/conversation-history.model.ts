import {
    Table,
    Column,
    Model,
    DataType,
    PrimaryKey,
    Default,
    CreatedAt,
    UpdatedAt,
    Index
} from 'sequelize-typescript';

@Table({
    tableName: 'conversation_history',
    timestamps: true,
    indexes: [
        {
            fields: ['session_id', 'created_at']
        },
        {
            fields: ['created_at']
        }
    ]
})
export class ConversationHistoryModel extends Model<ConversationHistoryModel> {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column(DataType.UUID)
    declare id: string;

    @Column({
        type: DataType.STRING(255),
        allowNull: false
    })
    @Index
    session_id: string;

    @Column({
        type: DataType.TEXT,
        allowNull: false
    })
    message: string;

    @Column({
        type: DataType.ENUM('user', 'assistant', 'system'),
        allowNull: false
    })
    role: 'user' | 'assistant' | 'system';

    @Column({
        type: DataType.JSONB,
        allowNull: true
    })
    metadata: any;

    @CreatedAt
    @Column(DataType.DATE)
    created_at: Date;

    @UpdatedAt
    @Column(DataType.DATE)
    updated_at: Date;
}
