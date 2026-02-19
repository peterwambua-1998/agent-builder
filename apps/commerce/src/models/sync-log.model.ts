import {
    Table,
    Column,
    Model,
    DataType,
    PrimaryKey,
    Default,
    AllowNull,
    CreatedAt,
    UpdatedAt
} from 'sequelize-typescript';

@Table({
    tableName: 'sync_logs',
    timestamps: true
})
export class SyncLog extends Model {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column(DataType.UUID)
    declare id: string;

    @AllowNull(false)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare projectId: string;

    @AllowNull(false)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    declare userId: string;

    @Column(DataType.UUID)
    declare integrationId: string;

    @AllowNull(false)
    @Column(DataType.STRING)
    declare platform: string;

    @AllowNull(false)
    @Column(DataType.STRING)
    declare entityType: string;

    @Column(DataType.STRING)
    declare entityId: string;

    @AllowNull(false)
    @Column(DataType.STRING)
    declare action: string;

    @AllowNull(false)
    @Column(DataType.STRING)
    declare status: string;

    @Column(DataType.TEXT)
    declare message: string;

    @Column(DataType.JSONB)
    declare details: any;

    @Column(DataType.DATE)
    declare syncedAt: Date;

    @CreatedAt
    declare createdAt: Date;

    @UpdatedAt
    declare updatedAt: Date;
}
