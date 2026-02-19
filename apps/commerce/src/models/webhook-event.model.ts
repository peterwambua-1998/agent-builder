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
    tableName: 'webhook_events',
    timestamps: true
})
export class WebhookEvent extends Model {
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

    @AllowNull(false)
    @Column(DataType.STRING)
    declare platform: string;

    @AllowNull(false)
    @Column(DataType.STRING)
    declare eventType: string;

    @Column(DataType.JSONB)
    declare payload: any;

    @AllowNull(false)
    @Column(DataType.STRING)
    declare status: string;

    @Column(DataType.TEXT)
    declare errorMessage: string;

    @Column(DataType.DATE)
    declare processedAt: Date;

    @CreatedAt
    declare createdAt: Date;

    @UpdatedAt
    declare updatedAt: Date;
}
