import {
    Table,
    Column,
    Model,
    DataType,
    PrimaryKey,
    Default,
    AllowNull,
    ForeignKey,
    BelongsTo
} from 'sequelize-typescript';
import { WebhookRegistration } from './webhook_registration.model';

@Table({
    tableName: 'webhook_deliveries'
})
export class WebhookDelivery extends Model<WebhookDelivery> {
    @PrimaryKey
    @Default(DataType.UUIDV4)
    @Column({
        type: DataType.UUID
    })
    declare id: string;

    @ForeignKey(() => WebhookRegistration)
    @AllowNull(false)
    @Column({
        type: DataType.UUID,
        field: 'webhook_id'
    })
    declare webhookId: string;

    @AllowNull(true)
    @Column({
        type: DataType.STRING(100),
        field: 'event_id'
    })
    declare eventId: string;

    @AllowNull(true)
    @Column(DataType.JSON)
    declare payload: Record<string, any>;

    @AllowNull(false)
    @Column({
        type: DataType.STRING(20)
    })
    declare status: 'success' | 'failed' | 'pending';

    @AllowNull(true)
    @Column({
        type: DataType.INTEGER,
        field: 'status_code'
    })
    declare statusCode: number;

    @AllowNull(true)
    @Column(DataType.TEXT)
    declare responseBody: string;

    @Default(1)
    @Column({
        type: DataType.INTEGER,
        field: 'attempt_count'
    })
    declare attemptCount: number;

    @AllowNull(true)
    @Column({
        type: DataType.DATE,
        field: 'next_retry_at'
    })
    declare nextRetryAt: Date;

    @AllowNull(true)
    @Column({
        type: DataType.DATE,
        field: 'completed_at'
    })
    declare completedAt: Date;
}
