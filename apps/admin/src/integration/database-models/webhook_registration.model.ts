import {
    Table,
    Column,
    Model,
    DataType,
    PrimaryKey,
    Default,
    AllowNull
} from 'sequelize-typescript';

@Table({
    tableName: 'webhook_registrations',
    timestamps: true
})
export class WebhookRegistration extends Model<WebhookRegistration> {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column({
        type: DataType.UUID
    })
    declare id: string;

    @AllowNull(false)
    @Column({
        type: DataType.STRING(100)
    })
    declare name: string;

    @AllowNull(false)
    @Column({
        type: DataType.STRING(100)
    })
    declare source: string;

    @AllowNull(false)
    @Column({
        type: DataType.STRING(100),
        field: 'event_type',
        unique: true
    })
    declare eventType: string;

    @AllowNull(false)
    @Column({
        type: DataType.STRING(255),
        field: 'endpoint_url'
    })
    declare endpointUrl: string;

    @AllowNull(true)
    @Column({
        type: DataType.STRING(255),
        field: 'secret_token'
    })
    declare secretToken: string;

    @AllowNull(true)
    @Column(DataType.JSON)
    declare headers: Record<string, any>;

    @Default(true)
    @Column({
        type: DataType.BOOLEAN,
        field: 'is_active'
    })
    declare isActive: boolean;

    @Default(0)
    @Column({
        type: DataType.INTEGER,
        field: 'failure_count'
    })
    declare failureCount: number;

    @AllowNull(true)
    @Column({
        type: DataType.DATE,
        field: 'last_triggered_at'
    })
    declare lastTriggeredAt: Date;
}
