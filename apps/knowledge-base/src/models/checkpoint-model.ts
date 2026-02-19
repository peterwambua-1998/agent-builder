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
    tableName: 'checkpoints',
    timestamps: true,
    indexes: [
        {
            fields: ['thread_id', 'checkpoint_ns'],
            unique: true
        },
        {
            fields: ['updated_at']
        }
    ]
})
export class CheckpointModel extends Model<CheckpointModel> {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column(DataType.UUID)
    declare id: string;

    @Column({
        type: DataType.STRING(255),
        allowNull: false
    })
    @Index
    declare thread_id: string;

    @Column({
        type: DataType.STRING(255),
        allowNull: false,
        defaultValue: 'default'
    })
    declare checkpoint_ns: string;

    @Column({
        type: DataType.JSONB,
        allowNull: false
    })
    declare checkpoint: any;

    @Column({
        type: DataType.JSONB,
        allowNull: true
    })
    declare metadata: any;

    @CreatedAt
    @Column(DataType.DATE)
    declare created_at: Date;

    @UpdatedAt
    @Column(DataType.DATE)
    declare updated_at: Date;
}
