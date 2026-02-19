import {
    Table,
    Column,
    Model,
    DataType,
    ForeignKey,
    BelongsTo,
    AllowNull
} from 'sequelize-typescript';
import { Subscriber } from '../../subscribers/models/subscriber.model';

@Table({
    tableName: 'subscriber_usage_metrics',
    timestamps: true,
    indexes: [
        {
            unique: true,
            fields: ['subscriber_id', 'date']
        }
    ]
})
export class SubscriberUsageMetric extends Model {
    @Column({
        type: DataType.INTEGER,
        primaryKey: true,
        autoIncrement: true
    })
    declare id: number;
    @AllowNull(false)
    @Column({
        type: DataType.UUID,
        allowNull: false
    })
    userId: string;

    @ForeignKey(() => Subscriber)
    @Column({
        type: DataType.INTEGER,
        allowNull: false
    })
    subscriber_id: number;

    @Column({
        type: DataType.DATEONLY,
        allowNull: false
    })
    date: Date;

    @Column({
        type: DataType.INTEGER,
        defaultValue: 0
    })
    total_messages: number;

    @Column({
        type: DataType.INTEGER,
        defaultValue: 0
    })
    total_sessions: number;

    @Column({
        type: DataType.INTEGER,
        defaultValue: 0
    })
    total_tokens: number;

    @Column({
        type: DataType.INTEGER,
        defaultValue: 0
    })
    total_functions_executed: number;

    @Column({
        type: DataType.INTEGER,
        defaultValue: 0
    })
    total_images_generated: number;

    @Column({
        type: DataType.INTEGER,
        defaultValue: 0
    })
    api_calls: number;

    @Column({
        type: DataType.DECIMAL(10, 4),
        allowNull: true
    })
    estimated_cost: number;

    @BelongsTo(() => Subscriber)
    subscriber: Subscriber;
}
